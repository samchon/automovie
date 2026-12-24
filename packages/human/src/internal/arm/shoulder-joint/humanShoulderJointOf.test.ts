import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple, IAutoMovieHumanShoulderJoint } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanBodyLawPrepareSources } from "../../body-anatomy/body-law/humanBodyLawPrepareSources";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { humanShoulderJointOf } from "./humanShoulderJointOf";

// A few binary64 operations at coordinates below 4000 calibration mm.
const ROUNDING: number = 1e-11;

describe.each(Object.entries(HUMAN_TEST_PEOPLE))("humanShoulderJointOf of the %s", (_name, { params }) => {
  const { measures, shoulder: { shoulder }, headJoints } = humanBodyLawPrepareSources(params);
  const neck: AutoMovieVector3Tuple = [...headJoints.neck];
  neck[2] = measures.neckCircumference / (2 * Math.PI);
  const joint: IAutoMovieHumanShoulderJoint.IPlacement = humanShoulderJointOf(shoulder, neck, 1);

  test("the two sides mirror each other", (): void => {
    const other: IAutoMovieHumanShoulderJoint.IPlacement = humanShoulderJointOf(mirror(shoulder), mirror(neck), 1, -1);
    point(other.centre, mirror(joint.centre));
    assert.ok(nclose(other.projection, joint.projection, ROUNDING));
  });

  test("a level and a sloping shoulder hold the joint equally far off", (): void => {
    const level: IAutoMovieHumanShoulderJoint.IPlacement = humanShoulderJointOf(shoulder, [neck[0], shoulder[1], neck[2]], 1);
    assert.ok(nclose(distance(level.centre, shoulder), distance(joint.centre, shoulder), ROUNDING));
    // The offset turns with the line from the neck to the shoulder.
    const turned: number = angle(joint.centre, shoulder) - angle(level.centre, shoulder);
    assert.ok(nclose(turned, angle(shoulder, neck), 1e-9), `${turned}`);
  });

  test("twice the frame in twice the unit gives twice the place", (): void => {
    const large: IAutoMovieHumanShoulderJoint.IPlacement = humanShoulderJointOf(double(shoulder), double(neck), 2);
    point(large.centre, double(joint.centre));
    assert.ok(nclose(large.projection, 2 * joint.projection, ROUNDING));
  });

  test("the depth of the shoulder moves the joint along and nothing else", (): void => {
    const ahead: IAutoMovieHumanShoulderJoint.IPlacement =
      humanShoulderJointOf([shoulder[0] + 30, shoulder[1], shoulder[2]], neck, 1);
    point(ahead.centre, [joint.centre[0] + 30, joint.centre[1], joint.centre[2]]);
    assert.ok(nclose(ahead.projection, joint.projection, 0));
  });

  test.each([
    ["an acromion inside the neck", [shoulder[0], shoulder[1], neck[2] / 2], 1],
    ["an acromion straight above the neck", [shoulder[0], shoulder[1], neck[2]], 1],
    ["a zero calibration", shoulder, 0],
  ] satisfies [string, AutoMovieVector3Tuple, number][])("refuses %s", (_case, acromion, scale): void => {
    assert.throws((): unknown => humanShoulderJointOf(acromion, neck, scale), /Shoulder/);
  });
});

function mirror(p: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [p[0], p[1], -p[2]];
}

function double(p: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [2 * p[0], 2 * p[1], 2 * p[2]];
}

function distance(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/** Rise of the line from `b` to `a` in the frontal plane. */
function angle(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return Math.atan2(a[1] - b[1], a[2] - b[2]);
}

function point(actual: AutoMovieVector3Tuple, expected: AutoMovieVector3Tuple): void {
  for (const axis of [0, 1, 2] as const)
    assert.ok(nclose(actual[axis], expected[axis], ROUNDING), `${actual} vs ${expected}`);
}
