import { prepareHumanSkinPaint } from "./prepareHumanSkinPaint";
import { nclose } from "@automovie/config";
import type { IAutoMovieHumanPigmentation } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanSkinPigmentChange } from "../skin-marks/IHumanSkinPigmentChange";
import { humanSkinReflectance } from "./humanSkinReflectance";
import { prepareHumanSkinMarkTints } from "./prepareHumanSkinMarkTints";

type ITriple = readonly [number, number, number];

const DARK: IAutoMovieHumanPigmentation = { melanin: 0.35, eumelaninShare: 0.9, haemoglobin: 0.02, iris: "brown" };
const SAME = { scale: 1, add: 0 };
const PALE: IHumanSkinPigmentChange = { melanin: { scale: 0, add: 0 }, haemoglobin: SAME };
const BROWN: IHumanSkinPigmentChange = { melanin: { scale: 1.6, add: 0.035 }, haemoglobin: SAME };

/** Colour of skin with a share of the person's melanin under a change. */
function skin(share: number, { melanin, haemoglobin }: IHumanSkinPigmentChange): ITriple {
  return humanSkinReflectance(
    Math.min(0.5, melanin.scale * DARK.melanin * share + melanin.add), DARK.eumelaninShare,
    haemoglobin.scale * DARK.haemoglobin + haemoglobin.add,
  ).rgb;
}

test("a mark acts on the pigments of the skin where it lies", (): void => {
  // An arm of two vertices and a palm of two, joined by triangles that cross from one to the other.
  const corners: readonly number[] = [0, 1, 2, 1, 3, 2, 0, 1, 4];
  const share: readonly number[] = [1, 1, 0.2, 0.2, 1];
  const none: IHumanSkinPigmentChange = { melanin: SAME, haemoglobin: SAME };
  const base: ITriple = skin(1, none);
  const over = (from: ITriple, change: IHumanSkinPigmentChange): Float32Array =>
    Float32Array.from([2, 3].flatMap((v: number): number[] =>
      skin(share[v]!, change).map((value: number, c: number): number => value / from[c]!)));
  const colors: Float32Array = Float32Array.from(share.flatMap((part: number): ITriple => skin(part, none)));
  const { tints, most }: ReturnType<typeof prepareHumanSkinMarkTints> = prepareHumanSkinMarkTints(
    [{ ink: PALE }, { ink: BROWN }], DARK,
    { base, vertices: Uint32Array.of(2, 3), factors: over(base, none) },
    (change: IHumanSkinPigmentChange): { base: ITriple; factors: Float32Array } =>
      ({ base: skin(1, change), factors: over(skin(1, change), change) }),
    colors, corners,
  );
  const ratio: [number, number, number] = [0, 0, 0];
  [PALE, BROWN].forEach((change: IHumanSkinPigmentChange, f: number): void => {
    const { local, ratio: ordinary } = tints[f]!;
    // The triangle on the arm alone keeps the one ratio.
    assert.deepEqual([...local!.triangles], [1, 1, 0]);
    for (const weights of [[1, 0, 0], [0, 0, 1], [0.3, 0.3, 0.4], [0.05, 0.15, 0.8]] as ITriple[]) {
      local!.read(0, weights, ratio);
      for (let c: number = 0; c < 3; ++c) {
        const mixed = (of: (v: number) => number): number =>
          weights.reduce((sum: number, weight: number, k: number): number => sum + weight * of(corners[k]!), 0);
        // The drawn skin interpolates its own colour, and the mark multiplies that.
        const drawn: number = mixed((v: number): number => skin(share[v]!, none)[c]!) * ratio[c]!;
        assert.ok(nclose(drawn, mixed((v: number): number => skin(share[v]!, change)[c]!), 1e-6), `${f} ${weights} ${c}`);
      }
    }
    // A gutter texel beyond the palm's corner repeats that corner.
    local!.read(0, [-0.2, 0, 1.2], ratio);
    const palm: number[] = skin(0.2, change).map((value: number, c: number): number => value / skin(0.2, none)[c]!);
    ratio.forEach((value: number, c: number): void => {
      assert.ok(nclose(value, palm[c]!, 1e-6));
      assert.ok(nclose(most[f]![c]!, Math.max(ordinary[c]!, palm[c]!), 1e-6));
    });
  });
  // Lost melanin leaves one colour everywhere on the way from the arm to the palm.
  for (let step: number = 0; step <= 10; ++step) {
    const w: number = step / 10;
    tints[0]!.local!.read(0, [1 - w, 0, w], ratio);
    for (let c: number = 0; c < 3; ++c)
      assert.ok(nclose(((1 - w) * skin(1, none)[c]! + w * skin(0.2, none)[c]!) * ratio[c]!, skin(1, PALE)[c]!, 1e-6));
  }
});

test("a skin whose regions are unknown takes one ratio", (): void => {
  const never = (): never => assert.fail("no region was asked for");
  for (const paint of [undefined, { base: null, vertices: new Uint32Array(0), factors: new Float32Array(0) }]) {
    const { tints, most } = prepareHumanSkinMarkTints([{ ink: BROWN }], undefined, paint, never, new Float32Array(9), [0, 1, 2]);
    assert.equal(tints[0]!.local, null);
    assert.deepEqual(most[0], tints[0]!.ratio);
  }
});

test("Skip cover and ratio buffers for empty painted layers while keeping diagnostics", (): void => {
  for (const count of [16, 32]) {
    let calls = 0;
    const layers = Array.from({ length: count }, () => ({ ink: PALE, count: 0 }));
    const draw = (rows: typeof layers) => prepareHumanSkinMarkTints(
      rows, DARK, { base: [1, 1, 1], vertices: Uint32Array.of(0), factors: Float32Array.of(1, 1, 1) },
      () => { ++calls; return { base: [1, 1, 1], factors: Float32Array.of(2, 1, 1) }; },
      new Float32Array(9).fill(1), [0, 1, 2],
    );
    const empty = draw(layers);
    const live = { ink: BROWN, count: 1 };
    const mixed = draw([...layers, live]);
    const single = draw([live]);
    assert.deepEqual(mixed.most[count], single.most[0]);
    assert.deepEqual(mixed.tints[count]!.local!.triangles, single.tints[0]!.local!.triangles);
    const pixel = (tint: typeof mixed.tints[number]) => {
      const out: [number, number, number] = [0, 0, 0];
      tint.local!.read(0, [0.25, 0.25, 0.5], out);
      return out;
    };
    assert.deepEqual(pixel(mixed.tints[count]!), pixel(single.tints[0]!));
    const findings: Parameters<typeof prepareHumanSkinPaint>[4] = [];
    let faces = 0;
    const closed = new Proxy(new Uint8Array(count), {
      get(values, key) {
        if (key === "length") return values.length;
        ++faces;
        return values[Number(key)];
      },
    });
    const shape = {
      at: { owner: "face", station: 0.25, phase: 0.25 },
      widthMm: 10, heightMm: 10, across: ["missing"],
    };
    const painted = prepareHumanSkinPaint({
      patterns: [shape, { ...shape, repeat: { density: 0, seed: -1 }, reliefMm: 1 }],
    }, {
      owners: ["face"], closed, indices: Array.from({ length: count * 3 }, (_, i) => i % 3),
      positions: [0, 0, 0, 0.01, 0, 0, 0, 0.01, 0], normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
      coordinates: [0, 0, 0, 0, 1, 0, 0, 0, 1], filterRadiusMm: new Float64Array(count),
    }, { base: [1, 1, 1], factors: new Float32Array(9).fill(1) }, null, findings);
    assert.deepEqual(painted, {});
    assert.deepEqual(findings.map(({ path }) => path), [
      "skin.paint.patterns[0]", "skin.paint.patterns[0].across[0]",
      "skin.paint.patterns[1].across[0]", "skin.paint.patterns[1].repeat.seed",
    ]);
    assert.deepEqual([calls, faces, empty.tints.filter((tint) => tint.local).length], [2, 2, 0]);
    assert.deepEqual(draw(layers), empty);
  }
});
