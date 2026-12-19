import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanPosture } from "../../primitives/human/posture/AutoMovieMotionHumanPosture";
import { prepareEnteredBase } from "../motion-compiler/composition/prepareEnteredBase";
import { evaluatorPrepareRead } from "../evaluator/evaluatorPrepareRead";
import { prepareFrame } from "../hand-placement/human-hand/prepareFrame";
import { prepareHumanAuthoringResult } from "../part-composition/prepareHumanAuthoringResult";
import { prepareAuthoredHumanPhaseSequenceResult } from "../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareGripDrive } from "./prepareGripDrive";

/** The instants of one operation. */
type Instant = "start" | "reach" | "grip" | "stroke" | "back" | "end";

/** How near the hand stays to the part it works, metres. */
const NEAR: number = 0.01;

/** The seconds between two samples. */
const STEP: number = 1 / 240;

/** The fastest a joint of a paced reach travels, metres per second. */
const FASTEST: number = 5;

describe("prepareGripDrive", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const phases: IAutoMovieMotionHumanPhases<Instant> = requireMotionValue(
    prepareAuthoredHumanPhaseSequenceResult(context, {
      phases: [
        { name: "reach", length: 0.6, fixed: true, event: false },
        { name: "grip", length: 0.2, fixed: true },
        { name: "stroke", length: 0.8, fixed: true },
        { name: "back", length: 0.8, fixed: true },
      ],
    }),
  );
  const demand = body.poseResolution.prepareBones([
    "rightUpperArm",
    "rightLowerArm",
    "rightHand",
  ]);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);

  /** Work one free part that faces the performer. */
  function operate(
    point: IAutoMovieVector3,
    mechanism: IAutoMovieMotionHumanGrip.IMechanism,
    surface: "indexTip" | "grip",
  ): (time: number) => IAutoMovieMotionHumanPosture {
    const part = requireMotionValue(
      prepareGripDrive(context, {
        phases,
        target: {
          type: "world",
          transform: {
            position: point,
            rotation: AutoMovieCoreQuaternion.prepareAxisAngle({
              x: 1,
              y: 0,
              z: 0,
            })(-90),
          },
        },
        effector: { type: "hand", side: "right", surface },
        mechanism,
        time: "grip",
        driveStart: "stroke",
        holdEnd: "back",
        release: "back",
        end: "end",
      }),
    );
    const read = evaluatorPrepareRead(
      body,
      requireMotionValue(
        prepareHumanAuthoringResult(context, {
          phases,
          base: prepareEnteredBase(context, { phases }),
          parts: [part],
        }),
      ),
    );
    return (time: number): IAutoMovieMotionHumanPosture =>
      read(time, [], undefined, context.entry.posture);
  }

  function place(
    posture: IAutoMovieMotionHumanPosture,
    bone: "rightLowerArm" | "rightHand",
  ): IAutoMovieResolvedBone {
    return demand.map(display(posture))[AutoMovieCoreBoneIndex[bone]]!;
  }

  const button: IAutoMovieVector3 = { x: -0.15, y: 1.1, z: 0.5 };

  test("presses a free button at its place and moves the arm without a jump", () => {
    const read = operate(button, { type: "press", travel: 0.005 }, "indexTip");
    const tip = prepareFrame(body, "right", "indexTip", "point");
    const held: IAutoMovieVector3 = tip(
      body.poseResolution.resolveMap(display(read(phases.time("grip")))),
    ).point;
    assert.ok(AutoMovieCoreVector3.distance(held, button) < NEAR);
    const jumps: string[] = [];
    for (let time: number = STEP; time < phases.end; time += STEP)
      for (const bone of ["rightLowerArm", "rightHand"] as const) {
        const speed: number =
          AutoMovieCoreVector3.distance(
            place(read(time), bone).worldPosition,
            place(read(time - STEP), bone).worldPosition,
          ) / STEP;
        if (speed > FASTEST)
          jumps.push(`${bone} ${speed.toFixed(1)} m/s at ${time.toFixed(3)} s`);
      }
    assert.deepEqual(jumps, []);
  });
});
