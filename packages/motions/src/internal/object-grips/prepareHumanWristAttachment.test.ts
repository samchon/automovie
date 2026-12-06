import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanBody } from "../../body/AutoMovieMotionHumanBody";
import { m1 } from "../../executable/population/human-parameters/internal/m1";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareHumanGripFrame } from "./prepareHumanGripFrame";
import { prepareHumanWristAttachment } from "./prepareHumanWristAttachment";

function close(a: IAutoMovieRigidTransform, b: IAutoMovieRigidTransform): boolean {
  const p = (u: number, v: number): boolean => Math.abs(u - v) < 1e-12;
  const sign: number = a.rotation.w * b.rotation.w + a.rotation.x * b.rotation.x +
    a.rotation.y * b.rotation.y + a.rotation.z * b.rotation.z < 0 ? -1 : 1;
  return (
    p(a.position.x, b.position.x) && p(a.position.y, b.position.y) && p(a.position.z, b.position.z) &&
    p(a.rotation.x, sign * b.rotation.x) && p(a.rotation.y, sign * b.rotation.y) &&
    p(a.rotation.z, sign * b.rotation.z) && p(a.rotation.w, sign * b.rotation.w)
  );
}

describe("prepareHumanWristAttachment", () => {
  const canonical = AutoMovieHumanCanonicalBody.prepare(m1, { id: "m1-wrist-attachment", mass: 75 });
  const body: IAutoMovieMotionHumanBody = AutoMovieMotionHumanBody.create(
    canonical.skeleton,
    canonical.profile,
  );
  const bones = preparePoseBones(body, ["rightHand"])({
    skeleton: body.skeleton.id,
    root: null,
    joints: [{ bone: "rightHand", flexion: 25, abduction: -10, twist: 5 }],
  });

  test("expresses a wrist-local displacement in the grip socket's frame", () => {
    const attached = prepareHumanWristAttachment(body, "right")(bones);
    const socket = prepareHumanGripFrame(body, { side: "right" })(bones);
    const identity: IAutoMovieRigidTransform = {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    assert.ok(close(attached.displacement(identity), identity));
    // Moving the wrist by a local displacement and then reading the socket
    // equals reading the socket and then moving it by the converted one:
    // wrist * local * (wrist^-1 * socket) = socket * displacement(local).
    const local: IAutoMovieRigidTransform = {
      position: { x: 0.02, y: -0.01, z: 0.03 },
      rotation: { x: 0, y: Math.sin(Math.PI / 12), z: 0, w: Math.cos(Math.PI / 12) },
    };
    const compose = AutoMovieEngineRigidTransform.prepareCompose;
    const wristToSocket = AutoMovieEngineRigidTransform.prepareRelative(attached.wrist)(socket);
    const moved = compose(compose(attached.wrist)(local))(wristToSocket);
    assert.ok(close(moved, compose(socket)(attached.displacement(local))));
  });
});
