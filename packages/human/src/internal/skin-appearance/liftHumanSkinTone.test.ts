import { AutoMovieGeometryMath } from "@automovie/geometry";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { encodeHumanSrgb } from "./encodeHumanSrgb";
import { humanSkinReflectance } from "./humanSkinReflectance";
import { liftHumanSkinTone } from "./liftHumanSkinTone";
import { prepareHumanSkinTone } from "./prepareHumanSkinTone";
import { tintHumanSkinMark } from "./tintHumanSkinMark";

type ITriple = [number, number, number];

test("a bright lip shares its raised corners with adjacent skin and composes with lighter marks", (): void => {
  const corners = [0, 1, 2, 2, 1, 3, 3, 4, 5];
  const base: ITriple = [0.18, 0.08, 0.06];
  const factors = Float32Array.of(
    0.4, 0.8, 0.3, 0.8, 0.6, 0.6, 0.9, 0.8, 0.9,
    0.95, 1, 1, 1, 1, 1, 1, 1, 1,
  );
  const lip = { ratio: [1.4, 0.8, 1.15], triangles: Uint8Array.of(1, 0, 0) };
  for (const lift of [[1, 1, 1], [1.2, 1.1, 1.2]] as const) {
    const drawn = liftHumanSkinTone(base, factors, corners, lift, null, lip);
    if (lift[0] === 1)
      assert.deepEqual([0, 1, 2].map((t) => drawn.headroom.touches!(t)), [true, true, false]);
    else assert.equal(drawn.headroom.touches, undefined);
    for (const t of [0, 1, 2]) {
      const weights: ITriple = [0.2, 0.3, 0.5];
      const rise: ITriple = [1, 1, 1];
      drawn.headroom.read(t, weights, rise);
      for (let c: number = 0; c < 3; ++c) {
        const between = (values: Float32Array): number =>
          weights.reduce((sum, w, k) => sum + w * values[3 * corners[3 * t + k]! + c]!, 0);
        const original: number = between(factors) * base[c]!;
        const raised: number = between(drawn.factors) * drawn.base[c]!;
        assert.ok(nclose(raised / rise[c]!, original, 1e-6));
        if (t === 0) assert.ok(rise[c]! >= lift[c]! * lip.ratio[c]! - 1e-6);
        if (t === 2) assert.ok(nclose(rise[c]!, drawn.headroom.full[c]!, 1e-6));
      }
    }
  }
});

test("untouched skin keeps its colour and a lighter mark reaches white at most", (): void => {
  const corners: number[] = [0, 1, 2, 2, 1, 3];
  const wall: Uint8Array = Uint8Array.from([0, 1]);
  const white: ITriple = [0.9, 0.8, 0.8];
  // The last vertex lies near white, as a palm does.
  const factors: Float32Array = Float32Array.from([1, 1, 1, 0.6, 0.5, 0.5, 0.8, 0.9, 1, 1, 0.99, 0.98]);
  for (const base of [[0.12, 0.05, 0.03], [0.55, 0.35, 0.25], [0.95, 0.9, 0.85]] as ITriple[])
    for (const lift of [[1.2, 1.5, 2], [3, 6, 9]] as ITriple[]) {
      const lifted: ReturnType<typeof liftHumanSkinTone> =
        liftHumanSkinTone(base, factors, corners, lift, { color: white, triangles: wall });
      assert.ok(lifted.base.every((value: number): boolean => value > 0 && value <= 1));
      assert.ok(lifted.factors.every((value: number): boolean => value > 0 && value <= 1));
      const rise: ITriple = [0, 0, 0];
      for (let k: number = 0; k < 3; ++k) {
        lifted.headroom.read(0, [Number(k === 0), Number(k === 1), Number(k === 2)], rise);
        for (let c: number = 0; c < 3; ++c) {
          const own: number = base[c]! * factors[3 * k + c]!;
          const drawn: number = lifted.base[c]! * lifted.factors[3 * k + c]!;
          assert.ok(nclose(drawn / rise[c]!, own, 1e-6), `${base} ${lift} ${k} ${c}`);
          // The image may stay white over a full mark, or the skin reaches white.
          assert.ok(rise[c]! >= lift[c]! * (1 - 1e-6) || nclose(drawn, 1, 1e-6), `room ${rise[c]} of ${lift[c]}`);
        }
      }
      // Between corners of unlike colour the image still leaves the skin as it was.
      for (const weights of [[0.5, 0.3, 0.2], [0.1, 0.1, 0.8], [0, 0.5, 0.5]] as ITriple[]) {
        lifted.headroom.read(0, weights, rise);
        for (let c: number = 0; c < 3; ++c) {
          const between = (values: ArrayLike<number>): number =>
            weights.reduce((sum: number, weight: number, k: number): number => sum + weight * values[3 * k + c]!, 0);
          const drawn: number = (lifted.base[c]! * between(lifted.factors)) / rise[c]!;
          assert.ok(nclose(drawn, base[c]! * between(factors), 1e-6), `${weights} ${c}`);
        }
      }
      lifted.headroom.read(1, [1 / 3, 1 / 3, 1 / 3], rise);
      for (let c: number = 0; c < 3; ++c) {
        assert.ok(nclose(lifted.wall![c]! / rise[c]!, white[c]!, 1e-9));
        // One byte stands for untouched skin without a rounding of its own.
        const s: number = encodeHumanSrgb(1 / lifted.headroom.full[c]!) / 255;
        const linear: number = s <= 0.04045 ? s / 12.92 : AutoMovieGeometryMath.pow((s + 0.055) / 1.055, 2.4);
        assert.ok(nclose(linear * lifted.headroom.full[c]!, 1, 1e-9));
      }
    }
  assert.equal(liftHumanSkinTone([0.5, 0.5, 0.5], factors, corners, [2, 2, 2], null).wall, null);
});

test("skin without its melanin has one colour in a palm and on an arm", (): void => {
  const dark = { melanin: 0.35, eumelaninShare: 0.9, haemoglobin: 0.02 };
  const same = { scale: 1, add: 0 };
  const read: ReturnType<typeof prepareHumanSkinTone> = prepareHumanSkinTone(dark.eumelaninShare);
  const own: ReturnType<typeof read> = read(dark);
  assert.ok(own.regions.palm!.rgb.every((value: number, c: number): boolean => value > own.skin.rgb[c]!));
  assert.deepEqual(read(dark, { melanin: same, haemoglobin: same }), own);
  const bare: ReturnType<typeof read> =
    read(dark, { melanin: { scale: 0, add: 0 }, haemoglobin: same });
  assert.deepEqual(bare.regions.palm!.rgb, bare.skin.rgb);
  assert.deepEqual(bare.skin.rgb, humanSkinReflectance(0, 0.9, 0.02).rgb);
  // The blood of a flushed cheek stays, 1.8 times the ordinary share.
  assert.deepEqual(bare.regions.flush!.rgb, humanSkinReflectance(0, 0.9, 0.02 * 1.8).rgb);
});

test("a mark's ratio follows its pigments and the skin under it", (): void => {
  const fair = { melanin: 0.04, eumelaninShare: 0.6, haemoglobin: 0.02 };
  const dark = { melanin: 0.35, eumelaninShare: 0.9, haemoglobin: 0.02 };
  const same = { scale: 1, add: 0 };
  const none: readonly number[] = tintHumanSkinMark({ melanin: same, haemoglobin: same }, fair);
  assert.ok(none.every((ratio: number): boolean => ratio === 1));
  const spot = { melanin: { scale: 1, add: 0.06 }, haemoglobin: same };
  const [r, g, b]: readonly number[] = tintHumanSkinMark(spot, fair);
  assert.ok(b! < g! && g! < r! && r! < 1, "melanin takes blue most");
  const pale: readonly number[] = tintHumanSkinMark({ melanin: { scale: 0, add: 0 }, haemoglobin: same }, dark);
  assert.ok(pale.every((ratio: number): boolean => ratio > 1), "lost pigment lightens");
  // A patch without pigment looks the same on every skin.
  const bare: readonly number[] = humanSkinReflectance(0, 0.6, 0.02).rgb;
  const own: readonly number[] = humanSkinReflectance(0.35, 0.9, 0.02).rgb;
  pale.forEach((ratio: number, c: number): void => assert.ok(nclose(ratio * own[c]!, bare[c]!, 1e-9)));
  // Pigments stop at the public maxima.
  const deepest: readonly number[] = tintHumanSkinMark(
    { melanin: { scale: 9, add: 0 }, haemoglobin: { scale: 99, add: 0 } }, dark,
  );
  const most: readonly number[] = humanSkinReflectance(0.5, 0.9, 0.32).rgb;
  deepest.forEach((ratio: number, c: number): void => assert.ok(nclose(ratio * own[c]!, most[c]!, 1e-9)));
});

test("a transparent pigment change leaves tanned skin and nail edges unchanged", () => {
  const read = prepareHumanSkinTone(0.9);
  const same = { scale: 1, add: 0 };
  for (const melanin of [0.4, 0.5]) {
    const pigments = { melanin, haemoglobin: 0.001 };
    const bare = read(pigments);
    // Tan has 1.4 times the melanin and the nail edge has 0.3 times the blood.
    assert.deepEqual(read(pigments, { melanin: same, haemoglobin: same }), bare);
    const less = read(pigments, { melanin: { scale: 0, add: 0 }, haemoglobin: same });
    assert.deepEqual(less.regions.edge, read({ ...pigments, melanin: 0 }).regions.edge);
  }
});
