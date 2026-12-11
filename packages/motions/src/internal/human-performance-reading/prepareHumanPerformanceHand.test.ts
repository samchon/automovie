import { qclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { standingPerformanceState } from "../test/motions/standingPerformanceState";
import { prepareHumanPerformanceBones } from "./prepareHumanPerformanceBones";
import { prepareHumanPerformanceHand } from "./prepareHumanPerformanceHand";

describe("prepareHumanPerformanceHand", () => {
  test("projects the displayed wrist socket and holds it after an explicitly still ending", async () => {
    const { state } = await standingPerformanceState([], { sway: 0 });
    const person: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
    const { gripRight } = person.performer.body.surfaces.sockets;
    const boneIndex: number = AutoMovieEngineBoneIndex[gripRight.bone];
    const projectSocket =
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
        gripRight,
      );
    const bones = prepareHumanPerformanceBones(state, "actor", [
      gripRight.bone,
    ]);
    const rightHand = prepareHumanPerformanceHand(state, "actor", "right");

    for (const t of [0.2, 0.8, 1.6]) {
      const wristBone: IAutoMovieResolvedBone = bones(t)[boneIndex]!;
      const actual: IAutoMovieRigidTransform = rightHand(t);
      assert.ok(vclose(actual.position, projectSocket(wristBone), 1e-9));
      assert.ok(qclose(actual.rotation, wristBone.worldRotation, 1e-9));
    }

    const atEnd: IAutoMovieRigidTransform = rightHand(state.end);
    const pastEnd: IAutoMovieRigidTransform = rightHand(state.end + 3);
    assert.ok(vclose(pastEnd.position, atEnd.position, 1e-9));
    assert.ok(qclose(pastEnd.rotation, atEnd.rotation, 1e-9));
  });
});
