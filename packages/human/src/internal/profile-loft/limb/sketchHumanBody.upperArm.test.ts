import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { HUMAN_MEASURE_PLANES } from "../../measure-landmarks/HUMAN_MEASURE_PLANES";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { cutHumanArmRows } from "../../test/skin-rig/cutHumanArmRows";
import { drawHumanTestBody } from "../../test/skin-rig/drawHumanTestBody";
import { tapeHumanPoints } from "./tapeHumanPoints";

test.each(["smallWoman", "averageWoman", "heavyMan", "imani"] as const)("the drawn arm of %s fits the tape across the humerus at the armpit", (name): void => {
  const params = name === "imani" ? HUMAN_CAST[name]!.parameters : HUMAN_TEST_PEOPLE[name].params;
  const { joints, body, sketches } = drawHumanTestBody(params, undefined, "arm");
  const { point, normal } = HUMAN_MEASURE_PLANES.axillaryArmCircumference({ joints }, body);
  const side = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.cross(normal, [0, 0, 1]))!;
  const front = AutoMovieGeometrySolidVector.cross(side, normal);
  // The same plane can also cut the clavicle. The arm tape surrounds
  // the humerus and crosses each of its columns exactly once.
  const { rows, places } = sketches.arm!;
  const humerus = rows.filter((_, i) => places![i]! >= 1 && places![i]! <= 2);
  const cut = cutHumanArmRows(humerus, point, normal);
  assert.equal(cut.length, rows[0]!.length);
  const length = tapeHumanPoints(cut.map((one) => [AutoMovieGeometrySolidVector.dot(one, side), AutoMovieGeometrySolidVector.dot(one, front)]));
  // Allow half a millimetre for the chords between columns of the drawn arm.
  assert.ok(Math.abs(length - body.axillaryArmCircumference) <= 0.5, `${length} for ${body.axillaryArmCircumference}`);
});

/** Own: a line that turns back by less than 1.5 mm shows no hollow on a figure of 2 mm a pixel. */
const SEEN: number = 1.5;
/** From below the folds of the armpit to where the skin begins to crease in the bend of the elbow, in shares of the humerus. */
const PART = { from: 0.27, to: 0.88 } as const;

// Before the bone the biceps and behind it the triceps swell once each between the armpit and the elbow.
test.each(["averageWoman", "averageMan"] as const)("the upper arm of %s has one belly in front and one behind", (name): void => {
  const { joints, sketches } = drawHumanTestBody(HUMAN_TEST_PEOPLE[name].params, undefined, "arm");
  const [shoulder, elbow]: AutoMovieVector3Tuple[] = ["leftUpperArm", "leftLowerArm"].map((joint) => joints[joint]!);
  const bone: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(elbow!, shoulder!);
  const along: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(bone)!;
  const front: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub([0, 0, 1], AutoMovieGeometrySolidVector.scale(along, along[2])))!;
  for (const [side, out] of [["front", front], ["back", AutoMovieGeometrySolidVector.scale(front, -1)]] as const) {
    const line: { readonly way: number; readonly off: number }[] = sketches.arm!.rows.map((row) => {
      const farthest: AutoMovieVector3Tuple = row.map((point) => AutoMovieGeometrySolidVector.sub(point, shoulder!)).reduce((far, one) => (AutoMovieGeometrySolidVector.dot(one, out) > AutoMovieGeometrySolidVector.dot(far, out) ? one : far));
      return { way: AutoMovieGeometrySolidVector.dot(farthest, along) / AutoMovieGeometrySolidVector.norm(bone), off: AutoMovieGeometrySolidVector.dot(farthest, out) };
    }).filter(({ way }) => way >= PART.from && way <= PART.to);
    const offs: number[] = line.map(({ off }) => off);
    // How far the line lies inside the fullest places on both sides of it.
    const hollow: number = Math.max(...offs.map((off, i) => Math.min(Math.max(...offs.slice(0, i + 1)), Math.max(...offs.slice(i))) - off));
    assert.ok(hollow <= SEEN, `${side} ${hollow.toFixed(1)}, ${line.map(({ way, off }) => `${way.toFixed(2)}: ${off.toFixed(1)}`).join(", ")}`);
  }
});
