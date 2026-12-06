import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { testAffordance } from "../../../../tooling/test-runner/src/support/motions/testAffordance";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A digit pad follows a held hinge in the wrist frame with one timed drive.
 *
 * Scenarios:
 *
 * 1. The lever moves to 40 degrees, holds, and returns to rest. The digit goal
 *    claims only the holding hand and is independent of sample order.
 * 2. A site that rides no joint is refused as an affordance error.
 */
export async function test_motions_authoring_hand_drive_held(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing = motionActionContext(body, {}).entry.posture;
  const posture: IAutoMovieMotionHumanPosture = {
    ...standing,
    limbs: {},
    joints: {
      ...standing.joints,
      rightIndexProximal: [15, 0, 0],
      rightIndexIntermediate: [30, 0, 0],
      rightIndexDistal: [20, 0, 0],
    },
  };
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const pose = display(posture);
  const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(pose);
  const wrist = bones[AutoMovieEngineBoneIndex.rightHand]!;
  const proximal = bones[AutoMovieEngineBoneIndex.rightIndexProximal]!;
  const local = AutoMovieEngineRigidTransform.prepareLocalPoint({
    position: wrist.worldPosition,
    rotation: wrist.worldRotation,
  });
  const pad = AutoMovieMotionHumanHandFrame.prepareOfPose(
    body,
    "right",
    "indexPad",
  );
  const initial: IAutoMovieVector3 = pad(pose).point;
  // Put the lever's hinge on the index finger's proximal flexion axis.
  const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    proximal.worldRotation,
    { x: 0, y: 0, z: 1 },
  );
  const hinge = AutoMovieEngineMath.rotationBetween(
    { x: 0, y: 1, z: 0 },
    AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(wrist.worldRotation),
      axis,
    ),
  );
  const prop: IAutoMovieMotionHumanProp = {
    subject: "tool",
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {},
    affordances: [
      testAffordance("joint", "hinge", local(proximal.worldPosition), hinge, {
        travel: 40,
      }),
      testAffordance("lever", "button", local(initial), undefined, {
        rides: "joint",
      }),
      testAffordance("body", "handle", { x: 0, y: 0, z: 0 }),
    ],
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      posture,
      props: [prop],
      holds: { right: "tool" },
      carried: { right: prop.frame },
    },
  );
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "squeeze", length: 0.2, fixed: true },
        { name: "held", length: 0.5, fixed: true },
        { name: "release", length: 0.2, fixed: true },
      ],
    });
  function drive(site: string): IAutoMovieMotionHumanPreparedPart {
    return AutoMovieMotionHumanHand.driveHeld(context, {
      phases,
      prop: "tool",
      side: "right",
      by: { digit: "index", site },
      start: "start",
      time: "held",
      holdEnd: "release",
      end: "end",
    });
  }
  const part: IAutoMovieMotionHumanPreparedPart = drive("lever");
  const [actuation] = part.drives;
  if (actuation === undefined) throw new Error("The held lever has no drive");
  const { times, degree, coefficients } = actuation.travel;
  TestValidator.predicate(
    "the drive follows the lever window",
    part.drives.length === 1 && actuation.prop === prop.subject &&
      actuation.articulation === "joint" && actuation.travel.width === 1 &&
      times.length === 4 &&
      [[0, 0, 0], [0, 0.1, 20], [1, 0.5, 40], [2, 0.8, 20], [2, 0.9, 0]]
        .every(([segment, time, value]) => {
          const dt: number = time! - times[segment!]!;
          const first: number = segment! * (degree + 1);
          const travel: number = coefficients.slice(first, first + degree + 1)
            .reduce((sum, coefficient, power) => sum + coefficient * dt ** power, 0);
          return nclose(travel, value!, 1e-9);
        }),
  );
  TestValidator.equals("writes only the index digit", part.tracks.map((track) =>
    track.type === "joint" ? track.bone : track.type,
  ), [
    "rightIndexProximal", "rightIndexIntermediate", "rightIndexDistal",
  ]);
  const read = AutoMovieMotionHumanEvaluator.prepareRead(
    body,
    AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: preparedMotion.part(),
      parts: [part],
    }),
  );
  const at = (t: number): IAutoMovieVector3 =>
    pad(display(read(t, [], undefined, posture))).point;
  const turn = AutoMovieEngineQuaternion.prepareAxisAngle(axis);
  const expected: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    proximal.worldPosition,
    AutoMovieEngineQuaternion.rotateVector(
      turn(40),
      AutoMovieEngineVector3.subtract(initial, proximal.worldPosition),
    ),
  );
  const closed: IAutoMovieVector3 = at(0.5);
  const contact: number = AutoMovieEngineFilmTolerance.SITE;
  TestValidator.predicate(
    "the displayed pad follows the held lever and returns",
    vclose(at(0), initial, contact) && vclose(closed, expected, contact) &&
      AutoMovieEngineVector3.distance(closed, initial) > contact &&
      vclose(at(0.9 - 1e-6), initial, contact) &&
      vclose(at(0.5), closed, 1e-12),
  );
  TestValidator.equals(
    "a site that rides nothing refuses",
    captureRefusal(AutoMovieMotionHumanRefusal, () => drive("body"))?.axis,
    "by.site",
  );
}
