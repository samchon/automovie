import { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieJointConstraint, IAutoMovieJointRotationFrame, IAutoMovieQuaternion, IAutoMovieSwivelArcs } from "@automovie/interface";

import { prepareSwingTwistRefusedArcs } from "./prepareSwingTwistRefusedArcs";

const DEFAULT_JOINT_AXES = AutoMovieGeometryKinematicsOperations.DEFAULT_JOINT_AXES;

const GATED: IAutoMovieJointConstraint = {
  flexion: { min: -90, max: 90 },
  abduction: { min: -90, max: 90 },
  twist: { min: -30, max: 30 },
  swingTwist: { twist: { min: -30, max: 30 }, reach: 60 },
};
const JOINT: IAutoMovieJointRotationFrame = { axes: DEFAULT_JOINT_AXES };

// A turn about +y twists the joint; one about +x swings it.
function about(axis: "x" | "y"): (angle: number) => IAutoMovieQuaternion {
  return (angle: number): IAutoMovieQuaternion => {
    const sine: number = Math.sin((angle * Math.PI) / 360);
    return { x: axis === "x" ? sine : 0, y: axis === "y" ? sine : 0, z: 0, w: Math.cos((angle * Math.PI) / 360) };
  };
}

// Whether a refused set holds the swivel, degrees; the union lists each arc on three turns.
function refuses(arcs: IAutoMovieSwivelArcs.IArc[] | "all", degrees: number): boolean {
  return arcs === "all" || arcs.some(({ from, to }: IAutoMovieSwivelArcs.IArc): boolean => from <= degrees && degrees <= to);
}

describe("prepareSwingTwistRefusedArcs", () => {
  const refusedOf = prepareSwingTwistRefusedArcs({ basis: DEFAULT_JOINT_AXES, constraint: GATED, joint: JOINT });

  test("refuses the swivels whose twist leaves the gate's interval", () => {
    const refused = refusedOf(about("y"));
    for (const degrees of [90, 180, 270]) assert.equal(refuses(refused, degrees), true, `swivel ${degrees}`);
    for (const degrees of [0, 20, 340]) assert.equal(refuses(refused, degrees), false, `swivel ${degrees}`);
  });

  test("refuses the swivels that swing past the gate's reach", () => {
    const refused = refusedOf(about("x"));
    for (const degrees of [90, 180, 270]) assert.equal(refuses(refused, degrees), true, `swivel ${degrees}`);
    for (const degrees of [0, 30, 330]) assert.equal(refuses(refused, degrees), false, `swivel ${degrees}`);
  });

  test("refuses nothing without a gate, a joint frame or a matching basis", () => {
    assert.deepEqual(prepareSwingTwistRefusedArcs({ basis: DEFAULT_JOINT_AXES, constraint: null, joint: JOINT })(about("y")), []);
    assert.deepEqual(prepareSwingTwistRefusedArcs({ basis: DEFAULT_JOINT_AXES, constraint: { ...GATED, swingTwist: null }, joint: JOINT })(about("y")), []);
    assert.deepEqual(prepareSwingTwistRefusedArcs({ basis: DEFAULT_JOINT_AXES, constraint: GATED })(about("y")), []);
    assert.deepEqual(
      prepareSwingTwistRefusedArcs({ basis: { ...DEFAULT_JOINT_AXES, twistPlacement: "distal" }, constraint: GATED, joint: JOINT })(about("y")),
      [],
    );
  });
});
