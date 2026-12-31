import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { drawHumanTestBody } from "../../test/skin-rig/drawHumanTestBody";

/** Places along the hand in shares of the third metacarpal, some 4 mm apart on an adult: from before the wrist to where the thumb stands out. */
const PLACES: readonly number[] = Array.from({ length: 11 }, (_, i) => -0.12 + 0.055 * i);
/** Own: the outline turns over some 24 mm by the 32 degrees that the thumb stands out. A turn of 17 degrees within 4 mm showed as a step. */
const TURN: number = 11;

// The outer side is that of the thumb, across the hand and in the line of the knuckles.
test.each(["averageWoman", "averageMan"] as const)("the side of the hand of %s turns evenly into the root of the thumb", (name): void => {
  const { joints, sketches } = drawHumanTestBody(HUMAN_TEST_PEOPLE[name].params, undefined, "arm");
  const [wrist, middle, index, little]: AutoMovieVector3Tuple[] =
    ["leftHand", "leftMiddleProximal", "leftIndexProximal", "leftLittleProximal"].map((joint) => joints[joint]!);
  const bone: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(middle!, wrist!);
  const along: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(bone)!;
  const knuckles: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(index!, little!);
  const out: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(knuckles, AutoMovieGeometrySolidVector.scale(along, AutoMovieGeometrySolidVector.dot(knuckles, along))))!;
  // The arm's sketch goes on into the palm. Each point runs on straight to the same one of the next section.
  const outs: number[] = PLACES.map((place) => Math.max(...["arm", "thumb"].flatMap((part) => {
    const { rows } = sketches[part]!;
    return rows.slice(1).flatMap((row, i) => row.flatMap((to, j): number[] => {
      const from: AutoMovieVector3Tuple | undefined = rows[i]![j];
      if (!from) return [];
      const [low, high]: number[] = [from, to].map((point) => AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(point, wrist!), along) - place * AutoMovieGeometrySolidVector.norm(bone));
      return low! < 0 === high! < 0 ? [] : [AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(AutoMovieGeometrySolidVector.add(from, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(to, from), low! / (low! - high!))), wrist!), out)];
    }));
  })));
  const slopes: number[] = outs.slice(1).map((one, i) => AutoMovieGeometryMath.atan2((one - outs[i]!) / ((PLACES[i + 1]! - PLACES[i]!) * AutoMovieGeometrySolidVector.norm(bone)), 1) * 180 / Math.PI);
  assert.ok(slopes.slice(1).every((slope, i) => Math.abs(slope - slopes[i]!) <= TURN), slopes.map((slope) => slope.toFixed(0)).join(" "));
});
