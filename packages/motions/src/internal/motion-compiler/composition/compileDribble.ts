import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { extendHumanAuthoringContext } from "../../part-composition/extendHumanAuthoringContext";
import { prepareHumanAuthoringResult } from "../../part-composition/prepareHumanAuthoringResult";
import { compileHumanPart } from "./compileHumanPart";

/** Keep each release before the first refused push and retain only cues strictly before that push. */
export const compileDribble = () => {
  type Reader = ReturnType<typeof compileHumanPart<string>>;
  type Outcome = IAutoMovieMotionHumanAuthoring.IPartOutcome;
  let enter: Reader | undefined;
  let reach: Reader | undefined;
  let launch: Reader | undefined;
  return function activate(
    context: IAutoMovieMotionHumanActionContext,
    phases: IAutoMovieMotionHumanPhases<string>,
    hand: AutoMovieHumanSide,
    pushes: readonly number[],
    requests: {
      readonly stages: IAutoMovieMotionHumanReach.IStage<string>[];
      readonly ball: string;
      readonly interrupts: IAutoMovieMotionHumanPreparedCuts;
    },
  ): ReturnType<typeof prepareHumanAuthoringResult> {
    enter ??= compileHumanPart<string>({ type: "entered", props: {} });
    const base: Outcome = enter(context, phases, undefined, undefined, [])!;
    if ("success" in base)
      throw new Error("Entry must supply the original support.");
    const under: IAutoMovieMotionHumanActionContext = extendHumanAuthoringContext(
      context,
      [base],
    );
    reach ??=
      compileHumanPart<string>({ type: "input", operation: "reachArm", index: 0 });
    const arm: Outcome = reach(
      under,
      phases,
      {
        operands: [
          {
            type: "reachArm",
            props: {
              side: hand,
              stages: requests.stages,
              shape: "flat",
              recourse: [],
            },
          },
        ],
      },
      base,
      [],
    )!;
    if (!("success" in
      arm))
      throw new Error("A dribbling arm must report its outcome.");
    const parts: Outcome[] = [arm];
    if (arm.success) {
      const acted: IAutoMovieMotionHumanActionContext = extendHumanAuthoringContext(
        under,
        [arm.value],
      );
      for (const i of pushes) {
        launch ??=
          compileHumanPart<string>({ type: "input", operation: "custodyLaunch", index: 0 });
        const shot: Outcome = launch(
          acted,
          phases,
          {
            operands: [
              {
                type: "custodyLaunch",
                props: {
                  prop: requests.ball,
                  sides: [hand],
                  ...(i === 1 ? {} : { start: `push${i}` }),
                  time: `release${i}`,
                  aim: {
                    type: "rebound",
                    time: i === pushes.length ? "held" : `push${i + 1}`,
                  },
                },
              },
            ],
          },
          base,
          parts,
        )!;
        parts.push(shot);
        if ("success" in shot && !shot.success) {
          const at: number = phases.time(`push${i}`);
          parts[0] = {
            ...arm,
            value: {
              ...arm.value,
              events: [
                ...arm.value.events,
                ...phases.events().filter((
                  event: IAutoMovieMotionEvent,
                ): boolean => event.time < at),
              ],
            },
          };
          break;
        }
      }
    }
    return prepareHumanAuthoringResult(context, {
      phases,
      base,
      parts,
      decisive: "release1",
      family: "dribble",
      interrupts: requests.interrupts,
      ...(context.carrier === undefined ? {} : { overlay: true }),
    });
  };
};
