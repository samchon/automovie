import {
  AutoMovieEngineAffordanceArticulation,
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { GripDriveFixture } from "../../../../tooling/test-runner/src/support/motions/authoring/internal/GripDriveFixture";
import { GripGeometryFixture } from "../../../../tooling/test-runner/src/support/motions/authoring/internal/GripGeometryFixture";

/**
 * Close a driven hinge to its lower stop in the displayed action.
 *
 * Scenarios:
 * 1. The hand closes a partly open rail. The hinge stays within its range
 *    through release, and the handle returns to its rest position.
 * 2. A stroke that requests a quarter degree below the lower stop refuses.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the held lower stop and the out-of-range command.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the articulation and handle through public Grip.drive and film playback.
 * @evidence contracts/development/testing.md#independent-expectations A six-degree closing stroke from six degrees passes through three degrees and seats the handle at its authored rest position.
 */
export async function test_motions_authoring_grip_drive_hinge_stop(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entered: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const shoulder: IAutoMovieVector3 = body.poseResolution.resolveMap(
    entered.entry.pose,
  )[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const rail: IAutoMovieMotionHumanProp = GripDriveFixture.hingedRail(
    shoulder.x,
  );
  const initial: number = 6;
  const input = AutoMovieEngineAffordanceArticulation.prepareInput(
    rail.affordances!,
    "hinge",
  );
  const prop: IAutoMovieMotionHumanProp = {
    ...rail,
    tracks: [
      {
        articulation: "hinge",
        start: 0,
        duration: 0.1,
        travel: (): number => initial,
      },
    ],
    articulate: (state): IAutoMovieMotionHumanProp.IPosed => {
      const travel: number = state.hinge ?? 0;
      assert.ok(
        input(travel).success,
        `hinge travel ${travel}° is outside its range`,
      );
      return rail.articulate!(state);
    },
  };
  const film: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
    seed: "grip-drive-hinge-stop",
    performers: [
      {
        subject: "operator",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
    ],
    props: [prop],
    composition: AutoMovieMotionHumanChain.subject("operator").play({
      name: "close",
      anchor: "close",
      params: {},
      template: (context) => {
        const phases: IAutoMovieMotionHumanPhases = GripGeometryFixture.phasesOf(context);
        const drive = (angle: number): IAutoMovieMotionHumanPreparedPart =>
          AutoMovieMotionHumanGrip.drive(context, {
            phases,
            target: GripGeometryFixture.BAR,
            effector: { type: "hand", side: "right", surface: "grip" },
            mechanism: { type: "swing", angle },
            time: "contact",
            holdEnd: "release",
            end: "end",
          });
        assert.throws(
          () => drive(-initial - 0.25),
          (error: unknown): boolean =>
            error instanceof AutoMovieMotionHumanRefusal &&
            error.kind === "parameter" &&
            error.axis === "mechanism",
        );
        return AutoMovieMotionHumanAuthoring.prepare(context, {
          phases,
          base: AutoMovieMotionHumanBase.entered(context, { phases }),
          parts: [drive(-initial)],
        });
      },
    }).node,
  });
  const start: number = film.time({ of: "close", event: "drive" });
  const end: number = film.time({ of: "close", event: "driven" });
  const state = film.state("rail");
  const site = film.site("rail", "bar");
  const rest: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    rail.frame.position,
    rail.affordances![0]!.frame.translation,
  );
  assert(nclose(state(start).hinge!, initial, 1e-12));
  assert(nclose(state((start + end) / 2).hinge!, initial / 2, 1e-12));
  for (const second of [end - 1e-6, end, end + 0.1]) {
    const travel: number = state(second).hinge!;
    const tolerance: number = second < end ? 1e-12 : 0;
    assert.ok(
      travel >= 0 && nclose(travel, 0, tolerance),
      `hinge at ${second} s is ${travel}°`,
    );
    assert(vclose(site(second).position, rest, 1e-8));
  }
}
