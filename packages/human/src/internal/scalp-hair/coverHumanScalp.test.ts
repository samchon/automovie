import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanHairStrands } from "./IHumanHairStrands";
import { coverHumanScalp } from "./coverHumanScalp";

const CENTRE: AutoMovieVector3Tuple = [0, 1.5, 0];
const RADIUS: number = 0.1;
const HALF: number = 0.0001;

/** Upright hairs a millimetre apart over a cap of the head, each written as `rows` short ones. */
function stand(length: number, rows: number): Pick<IHumanHairStrands, "count" | "points" | "positions" | "radii"> {
  const positions: number[] = [];
  const radii: number[] = [];
  let count: number = 0;
  for (let i: number = -20; i <= 20; ++i)
    for (let j: number = -20; j <= 20; ++j) {
      const x: number = 0.001 * i;
      const z: number = 0.001 * j;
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
