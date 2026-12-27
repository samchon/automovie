import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { drawHumanTestBody } from "../../test/skin-rig/drawHumanTestBody";

/** Own: a line that turns back by less than 1.5 mm shows no hollow on a figure of 2 mm a pixel. */
const SEEN: number = 1.5;
/** From below the folds of the armpit to where the skin begins to crease in the bend of the elbow, in shares of the humerus. */
const PART = { from: 0.27, to: 0.88 } as const;

// Before the bone the biceps and behind it the triceps swell once each between the armpit and the elbow.
test.each(["averageWoman", "averageMan"] as const)("the upper arm of %s has one belly in front and one behind", (name): void => {
  const { joints, sketches } = drawHumanTestBody(HUMAN_TEST_PEOPLE[name].params, undefined, "arm");
  const [shoulder, elbow]: AutoMovieVector3Tuple[] = ["leftUpperArm", "leftLowerArm"].map((joint) => joints[joint]!);
  const bone: AutoMovieVector3Tuple = V.sub(elbow!, shoulder!);
  const along: AutoMovieVector3Tuple = V.unit(bone)!;
  const front: AutoMovieVector3Tuple = V.unit(V.sub([0, 0, 1], V.scale(along, along[2])))!;
  for (const [side, out] of [["front", front], ["back", V.scale(front, -1)]] as const) {
    const line: { readonly way: number; readonly off: number }[] = sketches.arm!.rows.map((row) => {
      const farthest: AutoMovieVector3Tuple = row.map((point) => V.sub(point, shoulder!)).reduce((far, one) => (V.dot(one, out) > V.dot(far, out) ? one : far));
      return { way: V.dot(farthest, along) / V.norm(bone), off: V.dot(farthest, out) };
    }).filter(({ way }) => way >= PART.from && way <= PART.to);
    const offs: number[] = line.map(({ off }) => off);
    // How far the line lies inside the fullest places on both sides of it.
    const hollow: number = Math.max(...offs.map((off, i) => Math.min(Math.max(...offs.slice(0, i + 1)), Math.max(...offs.slice(i))) - off));
    assert.ok(hollow <= SEEN, `${side} ${hollow.toFixed(1)}, ${line.map(({ way, off }) => `${way.toFixed(2)}: ${off.toFixed(1)}`).join(", ")}`);
  }
});
