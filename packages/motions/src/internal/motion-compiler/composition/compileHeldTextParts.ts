import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
} from "@automovie/interface";

import type { AutoMovieMotionHumanFingerActs } from "../../../templates/interaction/handling/AutoMovieMotionHumanFingerActs";
import type { IStroke } from "../../finger-acts/IStroke";
import { prepareHeldTextWrist } from "../../finger-acts/prepareHeldTextWrist";
import { thumbKeys } from "../../finger-acts/thumbKeys";
import { prepareHumanHandSequence } from "../../gesture-vocabulary/phrases/prepareHumanHandSequence";
import { extendHumanAuthoringContext } from "../../part-composition/extendHumanAuthoringContext";
import { compileHumanPart } from "./compileHumanPart";

/** A carried display owns its wrist. Evaluate thumb contacts only over a successful wrist fit. */
export const compileHeldTextParts = () => {
  type Outcome = IAutoMovieMotionHumanAuthoring.IPartOutcome;
  let shift: ReturnType<typeof compileHumanPart<string>> | undefined;
  return function activate(
    context: IAutoMovieMotionHumanActionContext,
    wrist: Parameters<typeof prepareHeldTextWrist>[1],
    move: AutoMovieMotionHumanFingerActs.IHeldText["move"],
    bound: readonly IStroke[],
    start: number,
    end: number,
  ): Outcome[] {
    const { phases, prop, typing }: typeof wrist = wrist;
    const parts: Outcome[] = [];
    if (move !== undefined) {
      shift ??=
        compileHumanPart<string>({ type: "input", operation: "custodyMove", index: 0 });
      const carry: Outcome = shift(
        context,
        phases,
        {
          operands: [
            {
              type: "custodyMove",
              props: {
                prop,
                lead: wrist.holding,
                frame: move.frame,
                path: [{ time: bound.at(-1)!.landed, pose: move.pose }],
                recourse: [],
              },
            },
          ],
        },
        undefined,
        [],
      )!;
      parts.push(carry);
      if ("success" in carry && !carry.success) return parts;
      context =
        extendHumanAuthoringContext(context, ["success" in carry ? carry.value : carry]);
    }
    const arm: ReturnType<typeof prepareHeldTextWrist> = prepareHeldTextWrist(
      context,
      wrist,
    );
    parts.push(arm);
    if (arm.success)
      parts.push(prepareHumanHandSequence(
        extendHumanAuthoringContext(context, [arm.value]),
        { phases, side: typing, keys: thumbKeys(bound, typing), back: "end" },
        { prop, start, end },
      ));
    return parts;
  };
};
