import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { motionActionContext } from "../test/motions/motionActionContext";
import type { AutoMovieMotionHumanBalanceWalk } from "../../templates/activity/exercise/AutoMovieMotionHumanBalanceWalk";
import { prepareAuthoredBalanceWalk } from "./prepareAuthoredBalanceWalk";
import { readMotionFinding } from "../test/motions/readMotionFinding";

describe("prepareAuthoredBalanceWalk", (): void => {
  test("refuses a zero-length phase clock and undeclared beam props", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const stepTarget: IAutoMovieRigidTransform = {
      position: { x: 0, y: 0.2, z: 0.4 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };

    const timing: IAutoMovieMotionError = readMotionFinding(prepareAuthoredBalanceWalk(
          motionActionContext<AutoMovieMotionHumanBalanceWalk.Params>(body, {
            type: "footwork",
            on: "beam",
            phases: [{ name: "step", length: 0 }],
            steps: [
              {
                side: "left",
                leave: "start",
                time: "end",
                target: stepTarget,
              },
            ],
          }),
        ));
    assert.deepEqual([timing.kind, timing.axis], ["parameter", "phases"]);

    const missing: ReturnType<typeof prepareAuthoredBalanceWalk> = prepareAuthoredBalanceWalk(
      motionActionContext<AutoMovieMotionHumanBalanceWalk.Params>(body, {
        type: "footwork",
        on: "beam",
        phases: [{ name: "step", length: 0.8 }],
        steps: [
          { side: "left", leave: "start", time: "end", target: stepTarget },
        ],
      }),
    );
    const finding: IAutoMovieMotionError = readMotionFinding(missing);
    assert.equal(missing.value, null);
    assert.deepEqual([finding.kind, finding.axis, finding.value], ["affordance", "prop", "beam"]);
  });

  test("gives each plan its own terminal cuts", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const beam: IAutoMovieMotionHumanProp = {
      subject: "beam",
      frame: { position: { x: 0.6, y: 0.18, z: 0.4 }, rotation: AutoMovieCoreQuaternion.identity() },
      points: {},
      fixed: true,
    };
    const pose: IAutoMoviePose = motionActionContext(body, {}, { at: beam.frame.position }).entry.pose;
    const keyed: AutoMovieMotionHumanBalanceWalk.IKeyed = {
      type: "keyed",
      on: beam.subject,
      phases: [
        { name: "ready", length: 0.25, still: true, event: false },
        { name: "settle", length: 0.5, still: true },
      ],
      contacts: (["left", "right"] as const).map((side) => {
        const socket = body.surfaces.sockets[side === "left" ? "ballLeft" : "ballRight"];
        const bone: IAutoMovieResolvedBone =
          body.poseResolution.resolveMap(pose)[AutoMovieCoreBoneIndex[socket.bone]]!;
        return {
          effector: { type: "foot", side, point: "ball" },
          target: {
            position: AutoMovieCoreVector3.subtract(
              AutoMovieCoreVector3.add(
                bone.worldPosition,
                AutoMovieCoreQuaternion.rotateVector(bone.worldRotation, socket.point),
              ),
              beam.frame.position,
            ),
            rotation: beam.frame.rotation,
          },
        };
      }),
      keys: [],
    };
    const prepare = (): IAutoMovieMotionHumanPrepared => requireMotionValue(prepareAuthoredBalanceWalk(
      motionActionContext<AutoMovieMotionHumanBalanceWalk.Params>(body, keyed, {
        at: beam.frame.position,
        props: [beam],
      }),
    ));
    const first: IAutoMovieMotionHumanPrepared = prepare();
    const second: IAutoMovieMotionHumanPrepared = prepare();
    assert.deepEqual(first.interrupts, second.interrupts);
    assert.notEqual(first.interrupts, second.interrupts);
    assert.notEqual(first.interrupts.balanceWalk, second.interrupts.balanceWalk);
    assert.notEqual(first.interrupts.balanceWalk![0], second.interrupts.balanceWalk![0]);
    assert.notEqual(first.interrupts.balanceWalk![0]!.keep, second.interrupts.balanceWalk![0]!.keep);
  });
});
