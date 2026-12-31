import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanHairStrands } from "./IHumanHairStrands";
import { coverHumanScalp } from "./coverHumanScalp";
import { prepareHumanScalpFootprint } from "./prepareHumanScalpFootprint";

const CENTRE: AutoMovieVector3Tuple = [0, 1.5, 0];
const RADIUS: number = 0.1;
const HALF: number = 0.0001;

/** Upright hairs a millimetre apart over a cap of the head, each written as `rows` short ones. */
function stand(length: number, rows: number, spacing: number = 0.001): Pick<IHumanHairStrands, "count" | "points" | "positions" | "radii"> {
  const positions: number[] = [];
  const radii: number[] = [];
  let count: number = 0;
  for (let i: number = -20; i <= 20; ++i)
    for (let j: number = -20; j <= 20; ++j) {
      const x: number = spacing * i;
      const z: number = spacing * j;
      const y: number = Math.sqrt((RADIUS * RADIUS) - x * x - z * z);
      ++count;
      for (let row: number = 0; row < rows; ++row)
        [0, 0.5, 1].forEach((t: number, k: number): void => {
          const out: number = 1 + t * length / RADIUS;
          positions.push(CENTRE[0] + out * x, CENTRE[1] + out * y, CENTRE[2] + out * z);
          radii.push(k === 2 || row > 0 && k === 0 ? 0 : HALF);
        });
    }
  return { count, points: 3 * rows, positions: Float64Array.from(positions), radii: Float32Array.from(radii) };
}

const TOP: AutoMovieVector3Tuple = [CENTRE[0], CENTRE[1] + RADIUS, CENTRE[2]];

test("the scalp footprint admits every reachable bin and discards separated corners", (): void => {
  const mask = prepareHumanScalpFootprint();
  let probes: number = 0;
  for (let i: number = 0; i < 512; ++i) {
    const x: number = (i % 8) / 8;
    const y: number = (i >> 3 & 7) / 8;
    const z: number = (i >> 6) / 8;
    const bits: number = mask(x, y, z);
    for (let bit: number = 0; bit < 27; ++bit) {
      const dx: number = bit % 3 - 1;
      const dy: number = Math.floor(bit / 3) % 3 - 1;
      const dz: number = Math.floor(bit / 9) - 1;
      const gap = (v: number, d: number): number => Math.max(0, d - (v + 0.125), v - (d + 1));
      const distance: number = gap(x, dx) ** 2 + gap(y, dy) ** 2 + gap(z, dz) ** 2;
      if (bits & 1 << bit) ++probes;
      else assert.ok(distance > 1);
    }
  }
  assert.ok(probes <= 11688 && probes < 512 * 27);
  assert.equal(mask(1, 1, 1), mask(0.999, 0.999, 0.999));
});

test("direct and sparse bins agree through the edge of a covered cell", (): void => {
  // The four-centimetre span at unit spacing would fit below the footprint threshold.
  const strands = stand(0.01, 1, 0.003);
  const nearby = coverHumanScalp(strands, CENTRE);
  // A remote strand makes a sparse box. Its projected area is far outside
  // the radius of every sample, so the order and sums must be identical.
  const sparse = coverHumanScalp({
    ...strands,
    count: strands.count + 1,
    positions: Float64Array.from([...strands.positions, 2, 4, 2, 2, 4.01, 2, 2, 4.02, 2]),
    radii: Float32Array.from([...strands.radii, HALF, HALF, 0]),
  }, CENTRE);
  for (const x of [-0.065, -0.026, -0.02, -0.005, -1e-9, 0, 0.005, 0.02, 0.026, 0.065])
    for (const y of [TOP[1], TOP[1] - 0.004, TOP[1] + 0.005])
      assert.equal(nearby([x, y, 0.001]), sparse([x, y, 0.001]));
});

test("hair covers its scalp by its area, and skin away from it stays bare", (): void => {
  const cover: ReturnType<typeof coverHumanScalp> = coverHumanScalp(stand(0.004, 1), CENTRE);
  // Three quarters of 4 mm by 0.2 mm on each square millimetre.
  const area: number = 0.75 * 0.004 * 2 * HALF / 1e-6;
  assert.ok(Math.abs(cover(TOP) - (1 - AutoMovieGeometryMath.exp(-area))) < 0.03, `${cover(TOP)}`);
  assert.equal(cover([CENTRE[0], CENTRE[1] - RADIUS, CENTRE[2]]), 0);
});

test("only the first centimetre of a long hair counts", (): void => {
  const near: number = coverHumanScalp(stand(0.02, 1), CENTRE)(TOP);
  const far: number = coverHumanScalp(stand(0.2, 1), CENTRE)(TOP);
  assert.ok(Math.abs(near - far) < 0.01, `${near} ${far}`);
});

test("a row of short hairs covers as each of them does", (): void => {
  const one: number = -AutoMovieGeometryMath.log(1 - coverHumanScalp(stand(0.004, 1), CENTRE)(TOP));
  const two: number = -AutoMovieGeometryMath.log(1 - coverHumanScalp(stand(0.004, 2), CENTRE)(TOP));
  // The second hair begins without width, which leaves it two thirds of the first.
  assert.ok(Math.abs(two / one - 5 / 3) < 0.01, `${two / one}`);
});

test("a hair covers the skin from its root on, however far apart its points are", (): void => {
  const [near, far]: number[] = [2, 9].map((points: number): number => {
    // Hairs half a millimetre apart that lie side by side from one line on.
    const positions: number[] = [];
    for (let hair: number = -20; hair <= 20; ++hair) for (let k: number = 0; k < points; ++k) {
      const turn: number = 0.008 * k / (points - 1) / RADIUS;
      positions.push(CENTRE[0] + RADIUS * AutoMovieGeometryMath.sin(turn), CENTRE[1] + RADIUS * AutoMovieGeometryMath.cos(turn), CENTRE[2] + 0.0005 * hair);
    }
    return coverHumanScalp({
      count: 41, points, positions: Float64Array.from(positions), radii: new Float32Array(41 * points).fill(HALF),
    }, CENTRE)(TOP);
  });
  assert.ok(near! > 0.05 && Math.abs(near! - far!) < 0.02, `${near} ${far}`);
});


test("a tapered hair gives its first centimetre the width at the cut", (): void => {
  const coverage = (length: number, tip: number): number => coverHumanScalp({
    count: 1, points: 2,
    positions: new Float64Array([0.09, 0, 0, 0.09 + length, 0, 0]),
    radii: new Float32Array([HALF, tip]),
  }, [0, 0, 0])([0.09, 0, 0]);
  const cropped: number = coverage(0.01, HALF / 2);
  assert.ok(cropped > 0);
  assert.ok(Math.abs(coverage(0.02, 0) - cropped) < 1e-12);
});

test("zero-width links need no positions and a covered segment needs only its endpoints", (): void => {
  for (const points of [8, 16]) {
    const line: Float64Array = new Float64Array(3 * points);
    line.set([...TOP, TOP[0], TOP[1] + 0.02, TOP[2]], line.length - 6);
    const radii: Float32Array = new Float32Array(points);
    let reads: number = 0;
    const positions: Float64Array = new Proxy(line, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key, target);
      },
    });
    assert.equal(coverHumanScalp({ positions, radii, points, count: 1 }, CENTRE)(TOP), 0);
    assert.equal(reads, 0);
    radii[points - 1] = HALF;
    const cover = coverHumanScalp({ positions, radii, points, count: 1 }, CENTRE);
    const single = coverHumanScalp({
      positions: line.slice(-6), radii: radii.slice(-2), points: 2, count: 1,
    }, CENTRE);
    assert.ok(single(TOP) > 0);
    assert.equal(cover(TOP), single(TOP));
    assert.deepEqual(cover.bounds, single.bounds);
    assert.ok(reads <= 6);
  }
});
