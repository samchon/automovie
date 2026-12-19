import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { HUMAN_GRIP_CANDIDATES_CONTACT } from "../grasp/HUMAN_GRIP_CANDIDATES_CONTACT";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { prepareCloseHumanGrip } from "./prepareCloseHumanGrip";
import { prepareHumanGraspHand } from "./prepareHumanGraspHand";
import { prepareHumanGraspTargetModel } from "./prepareHumanGraspTargetModel";

/**
 * A slender precision handle whose 4 mm shaft sits at the right hand's reach.
 */
function slenderHandle(): IAutoMovieMotionHumanProp {
  const rotation = AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90);
  const out = { x: 0, y: 1, z: 0 };
  const along = { x: 0, y: 0, z: 1 };
  const grip: IAutoMovieAffordance = {
    id: "grip",
    kind: "handle",
    frame: AutoMovieCoreTransform.of(
      { x: 0, y: 0, z: 0 },
      AutoMovieCoreMath.quaternionFromBasis(along, out, AutoMovieCoreVector3.cross(along, out)),
    ),
    extent: null,
    grip: "precision",
    aperture: 0.008,
    length: 0.05,
  };
  return {
    subject: "dart",
    frame: {
      position: { x: -0.22, y: 0.95, z: 0.15 },
      rotation: AutoMovieCoreQuaternion.identity(),
    },
    points: {},
    shapes: [{
      id: "barrel",
      material: "brass",
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation,
      },
      kind: "capsule",
      radius: 0.004,
      halfLength: 0.07,
    }],
    affordances: [grip],
  };
}

describe("prepareCloseHumanGrip", () => {
  test("opens the precision grip thumb's saddle joint before it ends inside a slender handle", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const prop: IAutoMovieMotionHumanProp = slenderHandle();
    const target = prepareHumanGraspTargetModel(prop, "grip");
    assert.ok(target.success);
    const held = target.value.at(prop.frame!);
    const wrist = prepareHumanGraspHand(body, "right")(target.value.frame(prop.frame!));
    const closed = prepareCloseHumanGrip(body, "right", held.grip)(wrist, held.colliders);
    // The precision thumb pad opposes the finger pads (`AutoMovieGripKind`),
    // and no closing digit ends deeper in the part than the candidate contact
    // give.
    for (const gap of Object.values(closed.gaps)) {
      assert.ok(
        gap !== undefined && gap >= -HUMAN_GRIP_CANDIDATES_CONTACT,
        `digit gap ${gap} is deeper than the candidate contact give`,
      );
    }
    assert.ok(
      closed.gaps.Thumb !== undefined &&
        Math.abs(closed.gaps.Thumb) <= AutoMovieCoreFilmTolerance.SITE,
      `thumb pad gap ${closed.gaps.Thumb} misses the handle`,
    );
    assert.deepEqual(closed.inside, undefined);
  });
});
