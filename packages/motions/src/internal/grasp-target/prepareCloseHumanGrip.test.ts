import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanGripFrames } from "../body-kinematics/prepareHumanGripFrames";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareHumanColliderPlacementPlace } from "../collider-placement/prepareHumanColliderPlacementPlace";
import { HUMAN_GRIP_CANDIDATES_CONTACT } from "../grasp/HUMAN_GRIP_CANDIDATES_CONTACT";
import { prepareHumanGripChain } from "../grasp/prepareHumanGripChain";
import { HUMAN_DIGIT_NAMES } from "../hand-kinematics/HUMAN_DIGIT_NAMES";
import { readHumanDigitBones } from "../hand-kinematics/readHumanDigitBones";
import { certifyHumanDigits } from "../motion-compiler/certificate/certifyHumanDigits";
import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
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

  test("closes a power grip on a slim bar with no finger inside its neighbour", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const prop: IAutoMovieMotionHumanProp = slimBar(0.09, 0.015);
    const target = prepareHumanGraspTargetModel(prop, "grip");
    assert.ok(target.success);
    const held = target.value.at(prop.frame!);
    const wrist = prepareHumanGraspHand(body, "right")(target.value.frame(prop.frame!));
    const closed = prepareCloseHumanGrip(body, "right", held.grip)(wrist, held.colliders);
    const digits: AutoMovieHumanoidBone[][] = HUMAN_DIGIT_NAMES.map((name) =>
      readHumanDigitBones("right", name),
    );
    // Each digit held where the grip closed it, so the proof reads the closed
    // hand alone.
    const kept = (bones: readonly AutoMovieHumanoidBone[]): IAutoMovieMotionHumanPreparedJoint[] =>
      bones.map((bone) => {
        const [x, y, z] = closed.joints[bone] ?? [0, 0, 0];
        return prepareHumanJointTrack({
          bone,
          start: 0,
          end: 1,
          blend: "replace",
          angles: [0, 1].map((time) => ({ type: "stop" as const, time, value: { x, y, z } })),
        });
      });
    // Read at the touch a hand's sequence certifies its digits to
    // (`contact.touch`), as the hand that holds the bar will be.
    const crossed: string[] = digits.flatMap((a, i) =>
      digits.slice(i + 1).flatMap((b) =>
        certifyHumanDigits(
          motionActionContext(body, {}),
          [a, b],
          [...kept(a), ...kept(b)],
          0,
          1,
          1e-6,
        ).success
          ? []
          : [`${a[0]} / ${b[0]} at ${JSON.stringify([...a, ...b].map((bone) => closed.joints[bone]))}`],
      ),
    );
    assert.deepEqual(crossed, []);
  });

  test("closes the digits on the phalanges the body collides with", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const bones: AutoMovieHumanoidBone[] = HUMAN_DIGIT_NAMES.flatMap((name) =>
      readHumanDigitBones("right", name),
    );
    const grip = prepareHumanGripFrames(body, bones);
    const gripped = grip.capsules(grip.frames({}));
    const resolved = preparePoseBones(body)({ skeleton: body.skeleton.id, root: null, joints: [] });
    const placed = prepareHumanColliderPlacementPlace(body.colliders.segments)(resolved);
    const misses: string[] = bones.flatMap((bone) => {
      const own = placed.find((one) => one.bone === bone);
      const shape = own?.shapes.find((one) => one.kind === "capsule");
      const mine = gripped.find(
        (one) => one.shape === shape,
      );
      if (own === undefined || shape === undefined || shape.kind !== "capsule" || mine === undefined)
        return [`${bone} unplaced`];
      const ends = (frame: { position: IAutoMovieVector3; rotation: IAutoMovieQuaternion }) =>
        [1, -1].map((sign) =>
          AutoMovieCoreVector3.add(
            frame.position,
            AutoMovieCoreQuaternion.rotateVector(
              frame.rotation,
              AutoMovieCoreVector3.add(
                shape.transform.position,
                AutoMovieCoreQuaternion.rotateVector(shape.transform.rotation, {
                  x: 0,
                  y: sign * shape.halfLength,
                  z: 0,
                }),
              ),
            ),
          ),
        );
      const collided = ends(own.pose);
      const fit = ends(mine.frame);
      const apart = Math.max(
        ...collided.map((end, i) => AutoMovieCoreVector3.distance(end, fit[i]!)),
      );
      // The segment the curl reads for the phalanx: its joint to the next, the
      // distal one's to its tip.
      const digit = HUMAN_DIGIT_NAMES.find((name) => bone.includes(name))!;
      const chain = prepareHumanGripChain(body, "right")(digit);
      const at = chain.bones.indexOf(bone);
      const from = resolved[AutoMovieCoreBoneIndex[bone]]!;
      const next = chain.bones[at + 1];
      const core = [
        next === undefined
          ? AutoMovieCoreVector3.add(from.worldPosition, AutoMovieCoreQuaternion.rotateVector(from.worldRotation, chain.tip))
          : resolved[AutoMovieCoreBoneIndex[next]]!.worldPosition,
        from.worldPosition,
      ];
      const curled = Math.max(
        ...collided.map((end, i) => AutoMovieCoreVector3.distance(end, core[i]!)),
      );
      return apart > 1e-9 || curled > 1e-9
        ? [`${bone} ${apart} m apart, ${curled} m from its curl segment (radius ${shape.radius} / ${chain.radii[at]})`]
        : [];
    });
    assert.deepEqual(misses, []);
  });
});

/**
 * A slim object held by its side: a capsule along its +Y whose grip, a power
 * handle as wide as the capsule, faces its -X at half its length.
 */
function slimBar(length: number, radius: number): IAutoMovieMotionHumanProp {
  const out = { x: -1, y: 0, z: 0 };
  const along = { x: 0, y: 1, z: 0 };
  return {
    subject: "item",
    frame: {
      position: { x: -0.25, y: 0.95, z: 0.3 },
      rotation: AutoMovieCoreQuaternion.identity(),
    },
    points: {},
    shapes: [{
      id: "body",
      material: "wood",
      transform: {
        position: { x: 0, y: length / 2, z: 0 },
        rotation: AutoMovieCoreQuaternion.identity(),
      },
      kind: "capsule",
      radius,
      halfLength: length / 2 - radius,
    }],
    affordances: [{
      id: "grip",
      kind: "handle",
      frame: AutoMovieCoreTransform.of(
        { x: -radius, y: length / 2, z: 0 },
        AutoMovieCoreMath.quaternionFromBasis(along, out, AutoMovieCoreVector3.cross(along, out)),
      ),
      extent: null,
      grip: "power",
      aperture: 2 * radius,
      length,
    }],
  };
}
