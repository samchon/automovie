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
    [{ ink: PALE }, { ink: BROWN }, { ink: [0.5, 0.4, 0.3] }], DARK,
    { base, vertices: Uint32Array.of(2, 3), factors: over(base, none) },
    (change: IHumanSkinPigmentChange): { base: ITriple; factors: Float32Array } =>
      ({ base: skin(1, change), factors: over(skin(1, change), change) }),
    colors, corners,
  );
  assert.deepEqual(tints[2], { ratio: [0.5, 0.4, 0.3], local: null });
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
