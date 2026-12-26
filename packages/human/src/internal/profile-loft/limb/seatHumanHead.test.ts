import assert from "node:assert/strict";

import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { test } from "vitest";

import { HUMAN_HEAD_REACH } from "./HUMAN_HEAD_REACH";
import { seatHumanHead } from "./seatHumanHead";

/** Radius of a neck and of the trunk where the neck ends, and the degrees by which the shoulders fall from there. */
const NECK: number = 20;
const FOOT: number = 60;
const FALL: number = 20 * Math.PI / 180;
/** Millimetres between two joints of the upright bone. */
const BONE: number = 100;

test("the root of the head lies as deep under steep shoulders as under a neck", (): void => {
  const [sin, cos]: [number, number] = [AutoMovieGeometryMath.sin(FALL), AutoMovieGeometryMath.cos(FALL)];
  const radius = (place: number): number => FOOT + BONE * (3 - place) * cos / sin;
  const at = (place: number, turn: number): AutoMovieVector3Tuple => {
    const angle: number = turn * Math.PI / 180;
    return [radius(place) * AutoMovieGeometryMath.cos(angle), BONE * place, radius(place) * AutoMovieGeometryMath.sin(angle)];
  };
  const placeOf = ([, y]: AutoMovieVector3Tuple): number => y / BONE;
  const out = ([x, , z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => V.unit([x, 0, z])!;
  const turns: readonly number[] = [0, 40, 90, 200, 310];
  const [row] = seatHumanHead([turns.map((turn) => at(HUMAN_HEAD_REACH.from, turn))], {
    reach: { from: 0, root: 1, tip: 3, to: 3.2, depth: 0 }, at, placeOf,
    frame: (place) => ({ origin: [0, BONE * place, 0], front: [0, 0, 1], side: [1, 0, 0], along: [0, 1, 0] }),
    bearing: (point) => ({ direction: AutoMovieGeometryMath.atan2(point[2], point[0]) * 180 / Math.PI, out: out(point) }),
    over: ([x, y, z]) => AutoMovieGeometryMath.hypot(x, z) - radius(y / BONE),
  }, NECK);
  for (const [i, [x, y, z]] of row!.entries()) {
    const deep: number = (radius(y / BONE) - AutoMovieGeometryMath.hypot(x, z)) * sin;
    assert.ok(Math.abs(deep - HUMAN_HEAD_REACH.depth * NECK) < 1e-3, `${deep.toFixed(2)} mm deep in the direction ${turns[i]}`);
  }
});
