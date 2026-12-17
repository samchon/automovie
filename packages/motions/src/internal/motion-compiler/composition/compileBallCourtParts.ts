import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPartTrunkCrouch,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanReach,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { BallCourtInstant } from "../../court-ball/BallCourtInstant";
import { aim } from "../../court-ball/ball-court/aim";
import { prepareHumanAuthoringResult } from "../../part-composition/prepareHumanAuthoringResult";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { IDENTITY } from "../../reference-frames/IDENTITY";
import { compileHumanPart } from "./compileHumanPart";

/** Fit the hands first, publish the bend first, and solve the throw only when every part admits it. */
export const compileBallCourtParts = () => {
  type Reader = ReturnType<typeof compileHumanPart<BallCourtInstant>>;
  type Outcome = IAutoMovieMotionHumanAuthoring.IPartOutcome;
  type Aim = Parameters<typeof aim>;
  let reach: Reader | undefined;
  let bend: Reader | undefined;
  let watch: Reader | undefined;
  let launch: Reader | undefined;
  let enter: Reader | undefined;
  return function activate(
    context: Aim[0],
    phases: IAutoMovieMotionHumanPhases<BallCourtInstant>,
    hands: readonly AutoMovieHumanSide[],
    requests: {
      readonly arms: Record<AutoMovieHumanSide, IAutoMovieMotionHumanReach.IStage<BallCourtInstant>[]>;
      readonly crouch: IAutoMovieMotionHumanPartTrunkCrouch<BallCourtInstant>["props"];
      readonly ball: Aim[1];
      readonly kind: Aim[2];
      readonly row: Aim[3];
      readonly target: IAutoMovieVector3 | undefined;
      readonly entry: IAutoMovieRigidTransform;
      readonly prop: string;
      readonly carriers: readonly AutoMovieHumanSide[];
      readonly interrupts: IAutoMovieMotionHumanPreparedCuts;
    },
  ): ReturnType<typeof prepareHumanAuthoringResult> {
    const parts: Outcome[] = [];
    for (const side of hands) {
      reach ??=
        compileHumanPart<BallCourtInstant>({ type: "input", operation: "reachArm", index: 0, at: "beforeBase" });
      parts.push(reach(context, phases, { operands: [{
        type: "reachArm", projection: "arm",
        props: { side, stages: requests.arms[side], back: "end", shape: "flat", recourse: [] },
      }] }, undefined, [])!);
    }
    bend ??=
      compileHumanPart<BallCourtInstant>({ type: "input", operation: "trunkCrouch", index: 0, at: "beforeBase" });
    parts.unshift(
      bend(context, phases, { operands: [{ type: "trunkCrouch", props: requests.crouch }] }, undefined, [])!,
    );
    const target: IAutoMovieVector3 | undefined = requests.target;
    if (target !== undefined) {
      watch ??=
        compileHumanPart<BallCourtInstant>({ type: "input", operation: "lookAt", index: 0, at: "beforeBase" });
      parts.push(watch(context, phases, { operands: [{
        type: "lookAt", props: {
          start: "start", end: "end", target: { type: "world", transform: { position: target, rotation: IDENTITY } },
          recruit: "head", track: "frozen",
        },
      }] }, undefined, [])!);
    }
    if (
      parts.every(
        (part: Outcome): boolean => !("success" in part) || part.success,
      )
    ) {
      const shot: ReturnType<typeof aim> = aim(
        context,
        requests.ball,
        requests.kind,
        requests.row,
        target,
        requests.entry,
      );
      if (!shot.success) parts.push(shot);
      else {
        launch ??=
          compileHumanPart<BallCourtInstant>({ type: "input", operation: "custodyLaunch", index: 0, at: "beforeBase" });
        const released: Outcome = launch(
          context,
          phases,
          {
            operands: [
              {
                type: "custodyLaunch",
                props: {
                  prop: requests.prop,
                  sides: requests.carriers,
                  time: "stroke",
                  aim: shot.value,
                },
              },
            ],
          },
          undefined,
          [],
        )!;
        if (!("success" in
          released))
          throw new Error("A ball launch must report its outcome.");
        parts.push(withContactWarnings(released, shot));
      }
    }
    enter ??=
      compileHumanPart<BallCourtInstant>({ type: "entered", props: {} });
    return prepareHumanAuthoringResult(context, {
      phases,
      base: enter(context, phases, undefined, undefined, [])!,
      parts,
      decisive: "stroke",
      interrupts: requests.interrupts,
    });
  };
};
