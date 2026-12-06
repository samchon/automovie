import {
  AutoMovieEngineMotionChain,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { qclose } from "../../../../../../test/src/support/numeric/qclose";
import { vclose } from "../../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { prepareAdvance } from "../leggedArticulation-operations/prepareAdvance";
import { bindLeggedSwingFold } from "./bindLeggedSwingFold";
import { prepareLeggedFoldedSwing } from "./prepareLeggedFoldedSwing";

const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function link(name: string): IAutoMovieMotionChain.ILink {
  return {
    link: name,
    rest: { position: { x: 0, y: -0.3, z: 0 }, rotation: identity },
    axes: {
      flexion: { x: 1, y: 0, z: 0 },
      abduction: { x: 0, y: 0, z: 1 },
      twist: { x: 0, y: 1, z: 0 },
    },
    limit: { type: "free" },
  };
}

const chain: readonly IAutoMovieMotionChain.ILink[] = [
  link("shoulder"),
  link("upper"),
  link("lower"),
  link("cannon"),
  link("hoof"),
];

function forwardFrames(
  parent: IAutoMovieRigidTransform,
  rotations: readonly IAutoMovieQuaternion[],
): IAutoMovieRigidTransform[] {
  const frames: IAutoMovieRigidTransform[] = [];
  let current = parent;
  for (let i = 0; i < chain.length; ++i) {
    current = prepareAdvance(chain[i]!.rest)(current, rotations[i]!);
    frames.push(current);
  }
  return frames;
}

describe("prepareLeggedFoldedSwing", () => {
  const bound = bindLeggedSwingFold(chain, { link: "cannon", direction: 1 })!;
  const fold = prepareLeggedFoldedSwing(bound, chain);
  const parent: IAutoMovieRigidTransform = {
    position: { x: 0, y: 1.5, z: 0 },
    rotation: identity,
  };
  const restRotations: readonly IAutoMovieQuaternion[] = [
    identity,
    identity,
    identity,
    identity,
    identity,
  ];

  test("closes the folded chain onto the foot goal, preserves tip world attitude, and eases peak flexion when needed", () => {
    const tip = { x: 0, y: 0.45, z: 0.12 };
    const wantedHoof = AutoMovieEngineQuaternion.prepareAxisAngle({
      x: 1,
      y: 0,
      z: 0,
    })(20);

    const folded = fold(parent, restRotations, tip, wantedHoof, 35, { x: 0, y: 0, z: 1 });
    const frames = forwardFrames(parent, folded);
    const tolerance = 10 * AutoMovieEngineMotionChain.REACH_TOLERANCE;
    assert.ok(vclose(frames[4]!.position, tip, tolerance));
    assert.ok(qclose(frames[4]!.rotation, wantedHoof, 1e-6));

    // Near full leg extension (distance = 0.86 m with a = 0.3 m, u = -0.3y, v = -0.3y),
    // a 150 deg cannon fold makes the fused segment shorter than 0.56 m, so easing clamps it to close the triangle.
    const stretchedTip = { x: 0, y: 0.34, z: 0.04 };
    const eased = fold(parent, restRotations, stretchedTip, identity, 150, { x: 0, y: 0, z: 1 });
    const easedFrames = forwardFrames(parent, eased);
    assert.ok(vclose(easedFrames[4]!.position, stretchedTip, 1e-4));

    // Collinear bend side leaves rotations untouched.
    const collinear = fold(
      parent,
      restRotations,
      { x: 0, y: 0.5, z: 0 },
      identity,
      30,
      { x: 0, y: -1, z: 0 },
    );
    assert.equal(collinear, restRotations);
  });
});
