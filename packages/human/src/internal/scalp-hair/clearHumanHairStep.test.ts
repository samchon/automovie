import { AutoMovieCoreSolidVector as Vector } from "@automovie/core";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { clearHumanHairStep } from "./clearHumanHairStep";

type ICranium = Parameters<typeof clearHumanHairStep>[0];

const CENTRE: AutoMovieVector3Tuple = [0.2, 1.6, -0.1];
const RADIUS: number = 0.1;
const GAP: number = 0.0025;
const LENGTH: number = 0.005;

/** A round head without ears. */
const SPHERE: ICranium = { centre: CENTRE, obstruct: () => null, radius: () => RADIUS };

/** A point at a height above the centre and a distance aside, metres. */
function place(height: number, aside: number): AutoMovieVector3Tuple {
  return [CENTRE[0] + 0.6 * aside, CENTRE[1] + height, CENTRE[2] + 0.8 * aside];
}

test("a step aimed at any angle into the head keeps its length and its distance at once", (): void => {
  for (const height of [0.1025, 0.103, 0.1045, 0.107])
    for (const degrees of [180, 179.9, 179, 170, 150, 120]) {
      const angle: number = (degrees * Math.PI) / 180;
      const from: AutoMovieVector3Tuple = place(height, 0);
      const to: AutoMovieVector3Tuple = place(height + LENGTH * Math.cos(angle), LENGTH * Math.sin(angle));
      const end: AutoMovieVector3Tuple = clearHumanHairStep(SPHERE, from, to, LENGTH, GAP);
      const label: string = `${height} m at ${degrees} degrees`;
      assert.ok(Math.abs(Vector.distance(end, from) - LENGTH) < 1e-12, label);
      const away: number = Vector.distance(end, CENTRE);
      const wanted: number = Math.max(RADIUS + GAP, Vector.distance(to, CENTRE));
      assert.ok(Math.abs(away - wanted) < 1e-12, `${label} ends ${away} m from the centre, not ${wanted}`);
      // It turns in the plane it shared with the centre, to the side it leaned to.
      if (degrees === 180) continue;
      const aside: AutoMovieVector3Tuple = Vector.sub(end, from);
      assert.ok(Math.abs(0.8 * aside[0] - 0.6 * aside[2]) < 1e-12, `${label} leaves its plane`);
      assert.ok(0.6 * aside[0] + 0.8 * aside[2] > 0, `${label} turns back`);
    }
});

test("a step too short to reach the gap points straight out, and a clear one is kept", (): void => {
  const deep: AutoMovieVector3Tuple = place(0.09, 0);
  const out: AutoMovieVector3Tuple = clearHumanHairStep(SPHERE, deep, place(0.085, 0), LENGTH, GAP);
  assert.ok(Vector.distance(out, place(0.095, 0)) < 1e-12);
  const free: AutoMovieVector3Tuple = place(0.11, 0.003);
  assert.equal(clearHumanHairStep(SPHERE, place(0.107, 0), free, LENGTH, GAP), free);
});

test("skin that stands farther out along the turned end is cleared too", (): void => {
  // The head widens by a tenth of the sideways reach, as a brow or an ear root does.
  const widening: ICranium = {
    ...SPHERE,
    radius: (direction: AutoMovieVector3Tuple) => RADIUS + 0.01 * Math.hypot(direction[0], direction[2]),
  };
  const from: AutoMovieVector3Tuple = place(0.1026, 0);
  const end: AutoMovieVector3Tuple = clearHumanHairStep(widening, from, place(0.0976, 0.0001), LENGTH, GAP);
  const ray: AutoMovieVector3Tuple = Vector.sub(end, CENTRE);
  const away: number = Vector.norm(ray);
  const skin: number = RADIUS + 0.01 * Math.hypot(ray[0], ray[2]) / away;
  assert.ok(Math.abs(Vector.distance(end, from) - LENGTH) < 1e-12);
  assert.ok(away > skin, `ends ${away} m from the centre in skin reaching ${skin}`);
});

test("a step through an ear turns toward the far side of it", (): void => {
  const exit: AutoMovieVector3Tuple = place(0.106, 0.004);
  let calls: number = 0;
  const eared: ICranium = { ...SPHERE, obstruct: () => ++calls === 1 ? exit : null };
  const from: AutoMovieVector3Tuple = place(0.1035, 0);
  const end: AutoMovieVector3Tuple = clearHumanHairStep(eared, from, place(0.1035, 0.005), LENGTH, GAP);
  const out: AutoMovieVector3Tuple = Vector.unit(Vector.sub(exit, CENTRE))!;
  const aim: AutoMovieVector3Tuple = Vector.unit(Vector.sub(Vector.combine([[1, exit], [GAP, out]]), from))!;
  assert.ok(Vector.distance(end, Vector.combine([[1, from], [LENGTH, aim]])) < 1e-12);
  assert.equal(calls, 2);
});
