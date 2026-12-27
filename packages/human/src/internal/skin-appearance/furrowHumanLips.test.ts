import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanLipRelief } from "./IHumanLipRelief";
import { furrowHumanLips } from "./furrowHumanLips";
import { placeHumanLips } from "./placeHumanLips";

test("the furrows run from the seam to the border and leave both level", (): void => {
  const lips: IHumanLipRelief = furrowHumanLips(9);
  let across: number = 0;
  let along: number = 0;
  let deepest: number = 0;
  let deeper: number = 0;
  let count: number = 0;
  let paler: number = 0;
  let ridges: number = 0;
  for (let u: number = 0.15; u < 0.85; u += 0.002)
    for (let v: number = -0.85; v < 0.85; v += 0.05) {
      const [height, pigment]: readonly [number, number] = lips(u, v);
      assert.ok(Math.abs(height) <= 0.000061);
      if (height < -0.00003) {
        deeper += pigment;
        ++count;
      }
      if (height > 0.00001) {
        paler += pigment;
        ++ridges;
      }
      deepest = Math.min(deepest, height);
      // A fifth of a millimetre on a mouth of 50 mm with lips of 10 mm.
      across += Math.abs(lips(u + 0.004, v)[0] - height);
      along += Math.abs(lips(u, v + 0.02)[0] - height);
    }
  assert.ok(deepest < -0.00005, String(deepest));
  assert.ok(across > 2 * along, `${across} ${along}`);
  // A recess keeps the deeper colour of the lip, and a ridge is a little paler.
  assert.ok(count > 0 && deeper / count > 0.075, String(deeper / count));
  assert.ok(ridges > 0 && paler / ridges < 0, String(paler / ridges));
  for (const [u, v] of [[0.5, 0], [0.5, 1], [0.5, -1], [0, 0.5], [1, 0.5]] as const)
    assert.ok(lips(u, v).every((value: number): boolean => Math.abs(value) < 1e-12));
  assert.notEqual(lips(0.4, 0.5)[0], furrowHumanLips(10)(0.4, 0.5)[0]);
});

test("a place on the lips runs from the seam to either border", (): void => {
  const line = (up: number): AutoMovieVector3Tuple[] =>
    [-20, 0, 20].map((right: number): AutoMovieVector3Tuple => [0, right === 0 ? up : 1600, right]);
  const border = { upper: line(1608), lower: line(1590) };
  // The rim closes one millimetre over the middle of both corners.
  const rim: number[] = [0, 1.601, -0.001, 0, 1.601, 0.001];
  const place = placeHumanLips(rim, [0, 1], border, [0, 0])!;
  const near = (at: readonly [number, number], wanted: readonly [number, number]): void =>
    at.forEach((value: number, k: number): void => assert.ok(Math.abs(value - wanted[k]!) < 1e-6, at.join()));
  near(place(1.601, 0), [0.5, 0]);
  near(place(1.608, 0), [0.5, 1]);
  near(place(1.6045, 0), [0.5, 0.5]);
  near(place(1.5955, 0), [0.5, -0.5]);
  near(place(1.5, 0), [0.5, -1]);
  assert.equal(place(1.6, -0.03)[0], 0);
  // Without a rim the seam lies halfway, and without a border the heights tell it.
  near(placeHumanLips([], [], border, [0, 0])!(1.599, 0), [0.5, 0]);
  near(placeHumanLips([0, 1.6, -0.02, 0, 1.6, 0, 0, 1.6, 0.02], [0, 1, 2], undefined, [0.008, 0.01])!(1.595, 0), [0.5, -0.5]);
  assert.equal(placeHumanLips([], [], undefined, [0.008, 0.01]), null);
});


test("a sparse rim without borders keeps lip height when the head moves", () => {
  for (const height of [1.6, 1.2, 0, -0.2]) {
    const places = [0, height, -0.02, 0, height, 0, 0, height, 0.02];
    const sample = placeHumanLips(places, [0, 1, 2], undefined, [0.008, 0.01])!;
    for (const side of [-1, 1]) {
      const z = side * 0.01;
      // At half the lateral radius the ellipse rises sqrt(3)/2 of its height.
      const [u, v] = sample(height, z);
      assert.equal(u, side === 1 ? 0.75 : 0.25);
      assert.ok(Math.abs(v) < 1e-12);
      assert.ok(Math.abs(sample(height + 0.002 * Math.sqrt(3), z)[1] - 0.5) < 1e-12);
      assert.ok(Math.abs(sample(height - 0.0025 * Math.sqrt(3), z)[1] + 0.5) < 1e-12);
    }
  }
});
