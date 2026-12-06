import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanMeeting } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Fit an authored clasp for two standing partners 0.75 m apart.
 *
 * 1. Read the closed hand for the later subject and the open hand for the
 *    earlier subject. Both orders choose the same signed forearm clearance.
 * 2. Each wrist places its material palm socket at the authored point within
 *    1e-9 m, the tolerance for composing the rigid transforms.
 * 3. The earlier subject's offered digits stay open. The later closes at
 *    least one digit by more than 0.1 degree, the tolerance for joint angles.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Gives the two hand reads, the clearance agreement and the independent palm and finger tolerances.
 * @evidence contracts/development/testing.md#behavioral-verification Calls Meeting.clasp on two standing entries from a stored body and reads the returned wrist and digit keys.
 * @evidence contracts/development/testing.md#independent-expectations Reconstructs both palm points from the body's socket and returned rigid transforms. Subject order fixes the choice regardless of the input order. Closing changes an offered digit angle.
 */
export async function test_motions_authoring_meeting_clasp(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const gap: number = 0.75;
  const a: IAutoMovieMotionHumanMeeting.IClaspHand = {
    subject: "a",
    body,
    posture: motionActionContext(body, {}, { subject: "a" }).entry.posture,
    palm: { x: 1, y: 0, z: 0 },
    fingers: { x: 0, y: 0, z: 1 },
  };
  const b: IAutoMovieMotionHumanMeeting.IClaspHand = {
    subject: "b",
    body,
    posture: motionActionContext(body, {}, {
      subject: "b",
      at: { x: 0, y: 0, z: gap },
      yaw: 180,
    }).entry.posture,
    palm: { x: -1, y: 0, z: 0 },
    fingers: { x: 0, y: 0, z: -1 },
  };
  const point: IAutoMovieVector3 = {
    x: 0,
    y: body.measure.waistHeight + (a.posture.root.y + b.posture.root.y) / 2,
    z: gap / 2,
  };
  const open: IAutoMovieMotionHumanMeeting.IClasped =
    AutoMovieMotionHumanMeeting.clasp({
      side: "right",
      point,
      amplitude: 0.025,
      hands: [a, b],
      close: false,
    });
  const closed: IAutoMovieMotionHumanMeeting.IClasped =
    AutoMovieMotionHumanMeeting.clasp({
      side: "right",
      point,
      amplitude: 0.025,
      hands: [b, a],
      close: true,
    });
  TestValidator.predicate(
    "the paired clearance agrees in both orders",
    nclose(open.clearance, closed.clearance, 1e-9),
  );
  for (const { wrist } of [open, closed]) {
    const palm: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      wrist.point,
      AutoMovieEngineQuaternion.rotateVector(
        wrist.rotation,
        body.surfaces.sockets.palmRight.point,
      ),
    );
    TestValidator.predicate(
      "the wrist goal places the material palm",
      vclose(palm, point, 1e-9),
    );
  }
  TestValidator.predicate(
    "the offered hand's index stays straight",
    nclose(open.fingers.rightIndexProximal![0], 0, 0.1),
  );
  TestValidator.predicate(
    "the clasp curls at least one offered digit",
    (Object.keys(closed.offered) as AutoMovieHumanoidBone[]).some(
      (bone: AutoMovieHumanoidBone): boolean =>
        !nclose(closed.fingers[bone]![0], closed.offered[bone]![0], 0.1),
    ),
  );
}
