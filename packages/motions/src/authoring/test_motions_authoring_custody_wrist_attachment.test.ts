import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCustody,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanCustody } from "@automovie/motions";
import assert from "node:assert/strict";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A grip socket plays an in-hand move fitted around the wrist bone.
 *
 * Scenarios:
 * 1. Rotate and translate a material point expressed in each wrist's axes.
 *    Applying the converted move at the offset grip socket sends the point
 *    to the same world destination.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the two origins and the physical result that the conversion preserves.
 * @evidence contracts/development/testing.md#behavioral-verification Applies the public custody conversion on the left and right grip socket of a prepared body.
 * @evidence contracts/development/testing.md#independent-expectations Applies the authored move directly at the wrist to obtain the expected world point, independent of the grip-local conversion.
 */
export async function test_motions_authoring_custody_wrist_attachment(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const { pose } = motionActionContext(body, {}).entry;
  for (const side of ["left", "right"] as readonly AutoMovieHumanSide[]) {
    const wrist = `${side}Hand` as const;
    const socket = body.surfaces.sockets[side === "left"
      ? "gripLeft"
      : "gripRight"];
    const bones = body.poseResolution.prepareBones([wrist, socket.bone]).map(
      pose,
    );
    const socketBone: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[socket.bone]]!;
    const socketFrame: IAutoMovieRigidTransform = {
      position: AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(socket)(
        socketBone,
      ),
      rotation: socketBone.worldRotation,
    };
    const wristFrame: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.bone(
      bones[AutoMovieEngineBoneIndex[wrist]]!,
    );
    const rotate: IAutoMovieRigidTransform = {
      position: { x: 0.012, y: -0.004, z: 0.018 },
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
        90,
      ),
    };
    const local: IAutoMovieVector3 = { x: 0.03, y: -0.01, z: 0.04 };
    const world: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint(wristFrame)(
      local,
    );
    const socketLocal: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint(AutoMovieEngineRigidTransform.inverse(socketFrame))(
      world,
    );
    const attachment: IAutoMovieMotionHumanCustody.IWristAttachment = AutoMovieMotionHumanCustody.prepareWristAttachment(body, side)(
      pose,
    );
    const fromSocket = AutoMovieEngineRigidTransform.preparePoint(socketFrame);
    const actual: IAutoMovieVector3 = fromSocket(
      AutoMovieEngineRigidTransform.preparePoint(attachment.displacement(rotate))(
        socketLocal,
      ),
    );
    const expected: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint(wristFrame)(
      AutoMovieEngineRigidTransform.preparePoint(rotate)(local),
    );
    assert.ok(vclose(actual, expected, 1e-6));
  }
}
