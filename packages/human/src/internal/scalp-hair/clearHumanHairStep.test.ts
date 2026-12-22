import { AutoMovieGeometrySolidVector as Vector } from "@automovie/geometry";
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

test("an end between its least distance and its gap stays, and a nearer one moves out to the gap", (): void => {
  const gap: number = 0.0032;
  const least: number = 0.0028;
  const from: AutoMovieVector3Tuple = place(0.104, 0);
  /** A step that ends at one clearance over the skin. */
  function ended(clearance: number): AutoMovieVector3Tuple {
    const away: number = RADIUS + clearance;
    const height: number = (0.104 * 0.104 + away * away - LENGTH * LENGTH) / (2 * 0.104);
    return place(height, Math.sqrt(away * away - height * height));
  }
  for (const clearance of [0.003, 0.00281]) {
    const to: AutoMovieVector3Tuple = ended(clearance);
    assert.equal(clearHumanHairStep(SPHERE, from, to, LENGTH, gap, least), to);
    // Without a lower limit the same end moves.
    assert.ok(Vector.distance(clearHumanHairStep(SPHERE, from, to, LENGTH, gap), to) > 1e-4);
  }
  for (const clearance of [0.00279, 0.001]) {
    const end: AutoMovieVector3Tuple = clearHumanHairStep(SPHERE, from, ended(clearance), LENGTH, gap, least);
    assert.ok(Math.abs(Vector.distance(end, CENTRE) - RADIUS - gap) < 1e-12);
    assert.ok(Math.abs(Vector.distance(end, from) - LENGTH) < 1e-12);
  }
});

test("an end its caller has cleared is not measured again, and a step to it through an ear still turns", (): void => {
  const from: AutoMovieVector3Tuple = place(0.1025, 0);
  const to: AutoMovieVector3Tuple = place(0.1025, 0.005);
  let rays: number = 0;
  const counted: ICranium = {
    ...SPHERE,
    radius(): number {
      ++rays;
      return RADIUS;
    },
  };
  assert.equal(clearHumanHairStep(counted, from, to, LENGTH, GAP, null), to);
  assert.equal(rays, 0);
  let calls: number = 0;
  const eared: ICranium = {
    ...counted,
    obstruct: () => (calls++ === 0 ? place(0.106, 0.004) : null),
  };
  const end: AutoMovieVector3Tuple = clearHumanHairStep(eared, from, to, LENGTH, GAP, null);
  assert.notEqual(end, to);
  assert.ok(Math.abs(Vector.distance(end, from) - LENGTH) < 1e-12);
  // The turned end is a new one, so its own distance is measured.
  assert.ok(rays > 0);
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
  // The exit is met part way along, where the step needs that part of the gap.
  const part: number = Vector.distance(exit, from) / LENGTH;
  assert.ok(part < 1);
  const aim: AutoMovieVector3Tuple = Vector.unit(Vector.sub(Vector.combine([[1, exit], [part * GAP, out]]), from))!;
  assert.ok(Vector.distance(end, Vector.combine([[1, from], [LENGTH, aim]])) < 1e-12);
  assert.equal(calls, 2);
});

test("a step that leaves the skin beside its start turns by its gap over its length alone", (): void => {
  const from: AutoMovieVector3Tuple = place(0.1035, 0);
  const to: AutoMovieVector3Tuple = place(0.1035, 0.005);
  let calls: number = 0;
  const grazing: ICranium = {
    ...SPHERE, obstruct: () => ++calls === 1 ? place(0.1035, 1e-5) : null,
  };
  const end: AutoMovieVector3Tuple = clearHumanHairStep(grazing, from, to, LENGTH, GAP);
  // The whole gap added at the exit would stand the step on its root.
  assert.ok(Vector.distance(end, to) < 0.55 * LENGTH);
});

test("a step into the skin it starts on turns out of it", (): void => {
  const from: AutoMovieVector3Tuple = place(RADIUS, 0);
  // The skin leaves the round head on a slope beside the start, so an end can
  // keep its distance and lie behind the slope. The step comes out at its start.
  const slope: AutoMovieVector3Tuple = [0.6 * 0.8, 0.6, 0.8 * 0.8];
  for (const noise of [0, 1e-14]) {
    const sloped: ICranium = {
      ...SPHERE,
      radius: () => RADIUS / 2,
      obstruct: (start, end) => Vector.dot(slope, Vector.sub(end, start)) < 0
        ? [start[0] + noise, start[1], start[2] - noise]
        : null,
    };
    const end: AutoMovieVector3Tuple = clearHumanHairStep(sloped, from, place(RADIUS, -LENGTH), LENGTH, GAP);
    assert.ok(Vector.dot(slope, Vector.sub(end, from)) >= 0, `${noise}`);
    assert.ok(Math.abs(Vector.distance(end, from) - LENGTH) < 1e-12);
  }
});

test("a detour turns no farther than the obstacle asks", (): void => {
  const from: AutoMovieVector3Tuple = place(0.104, 0);
  // Every step closer than 60 degrees to the one aimed at meets the fold.
  const least: number = Math.PI / 3;
  const to: AutoMovieVector3Tuple = place(0.109, 0);
  const folded: ICranium = {
    ...SPHERE,
    obstruct: (_, end) => (end[1] - from[1]) / LENGTH > Math.cos(least) ? place(0.106, 0) : null,
  };
  const end: AutoMovieVector3Tuple = clearHumanHairStep(folded, from, to, LENGTH, GAP);
  const turn: number = Math.acos((end[1] - from[1]) / LENGTH);
  // The octant alone would lie at a right angle.
  assert.ok(turn >= least && turn < least + Math.PI / 90, `${turn * 180 / Math.PI} degrees`);
});

test("a step under an overhang clears the segment even when its end is outside", (): void => {
  const from: AutoMovieVector3Tuple = place(0.103, 0);
  const to: AutoMovieVector3Tuple = place(0.108, 0);
  const roof: ICranium = {
    ...SPHERE,
    obstruct: (_, end) => end[1] > CENTRE[1] + 0.104 ? place(0.106, 0) : null,
  };
  const end: AutoMovieVector3Tuple = clearHumanHairStep(roof, from, to, LENGTH, GAP);
  assert.equal(roof.obstruct(from, end), null);
  assert.ok(Vector.distance(CENTRE, end) >= RADIUS + GAP);
  assert.ok(Math.abs(Vector.distance(from, end) - LENGTH) < 1e-12);
});
