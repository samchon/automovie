import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanBody } from "../../body/AutoMovieMotionHumanBody";
import { m1 } from "../../executable/population/human-parameters/internal/m1";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { bindHumanGripFrame } from "./bindHumanGripFrame";

describe("bindHumanGripFrame", () => {
  const canonical = AutoMovieHumanCanonicalBody.prepare(m1, { id: "m1-grip-frame", mass: 75 });
  const body: IAutoMovieMotionHumanBody = AutoMovieMotionHumanBody.create(
    canonical.skeleton,
    canonical.profile,
  );
  const read = preparePoseBones(body, ["leftHand", "rightHand", "head"]);
  const pose = (bend: number): IAutoMovieResolvedBones =>
    read({
      skeleton: body.skeleton.id,
      root: null,
      joints: [
        { bone: "leftHand", flexion: bend, abduction: 0, twist: 0 },
        { bone: "rightHand", flexion: -bend, abduction: 10, twist: 0 },
      ],
    });

  for (const side of ["left", "right"] as const) {
    test(`rides the ${side} grip socket rigidly on its bone`, () => {
      const bound = bindHumanGripFrame(body, { side });
      const socket = body.surfaces.sockets[side === "left" ? "gripLeft" : "gripRight"];
      assert.equal(bound.index, AutoMovieEngineBoneIndex[socket.bone]);
      // The socket keeps one offset in its bone's frame whatever the pose,
      // and takes the bone's rotation.
      const local = (bones: IAutoMovieResolvedBones): IAutoMovieVector3 => {
        const frame = bound.frame(bones);
        const bone = bones[bound.index]!;
        assert.deepEqual(frame.rotation, bone.worldRotation);
        return AutoMovieEngineRigidTransform.prepareRelative(
          AutoMovieEngineRigidTransform.bone(bone),
        )(frame).position;
      };
      const a = local(pose(0));
      const b = local(pose(40));
      assert.ok(Math.abs(a.x - b.x) < 1e-12 && Math.abs(a.y - b.y) < 1e-12 && Math.abs(a.z - b.z) < 1e-12);
    });
  }

  test("reads a worn grip from its own bone", () => {
    const bound = bindHumanGripFrame(body, { side: "left", bone: "head" });
    assert.equal(bound.index, AutoMovieEngineBoneIndex.head);
    const bones = pose(20);
    assert.deepEqual(bound.frame(bones).position, bones[AutoMovieEngineBoneIndex.head]!.worldPosition);
  });
});
