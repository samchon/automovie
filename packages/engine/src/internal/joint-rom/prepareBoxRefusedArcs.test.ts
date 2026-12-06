import type { IAutoMovieJointConstraint, IAutoMovieQuaternion, IAutoMovieSwivelArcs } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { DEFAULT_JOINT_AXES } from "../kinematics/joint-axes/DEFAULT_JOINT_AXES";
import { prepareBoxRefusedArcs } from "./prepareBoxRefusedArcs";

const BOX: IAutoMovieJointConstraint = {
  flexion: { min: -10, max: 10 },
  abduction: { min: -10, max: 10 },
  twist: { min: -30, max: 30 },
};

// A swivel turns the joint about the default twist axis, +y.
function yaw(angle: number): IAutoMovieQuaternion {
  return { x: 0, y: Math.sin((angle * Math.PI) / 360), z: 0, w: Math.cos((angle * Math.PI) / 360) };
}

// Whether a refused set holds the swivel, degrees; the union lists each arc on three turns.
function refuses(arcs: IAutoMovieSwivelArcs.IArc[] | "all", degrees: number): boolean {
  return arcs === "all" || arcs.some(({ from, to }: IAutoMovieSwivelArcs.IArc): boolean => from <= degrees && degrees <= to);
}

describe("prepareBoxRefusedArcs", () => {
  test("refuses on the principal chart the swivels whose twist leaves the box", () => {
    const [principal] = prepareBoxRefusedArcs({ basis: DEFAULT_JOINT_AXES, constraint: BOX })(yaw);
    for (const degrees of [90, 180, 270]) assert.equal(refuses(principal, degrees), true, `swivel ${degrees}`);
    for (const degrees of [0, 20, 340]) assert.equal(refuses(principal, degrees), false, `swivel ${degrees}`);
  });

  test("refuses nothing on an unconstrained or swing-twist gated joint", () => {
    assert.deepEqual(prepareBoxRefusedArcs({ basis: DEFAULT_JOINT_AXES, constraint: null })(yaw), [[], []]);
    const gated: IAutoMovieJointConstraint = { ...BOX, swingTwist: { twist: { min: -30, max: 30 } } };
    assert.deepEqual(prepareBoxRefusedArcs({ basis: DEFAULT_JOINT_AXES, constraint: gated })(yaw), [[], []]);
  });
});
