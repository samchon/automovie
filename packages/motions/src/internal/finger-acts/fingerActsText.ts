import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPartHandSequence,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanFingerActs } from "../../templates/interaction/handling/AutoMovieMotionHumanFingerActs";
import { SIDES } from "../reference-frames/SIDES";
import { HELD_TEXT } from "./HELD_TEXT";
import type { IStroke } from "./IStroke";
import { prepareHeldText } from "./prepareHeldText";
import { prepareTextThumbs } from "./prepareTextThumbs";
import { recoveredCuts } from "./recoveredCuts";
import { thumbKeys } from "./thumbKeys";

/**
 * Text with both thumbs on a stationary touchscreen.
 */
export function fingerActsText(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanFingerActs.IText>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { taps, settle, held }: AutoMovieMotionHumanFingerActs.IText =
    context.params;
  const strokes: readonly IStroke[] = taps.map(
    (tap: AutoMovieMotionHumanFingerActs.IThumbTap, i: number): IStroke => ({
      ...tap,
      landed: `tap${i + 1}`,
      released: `tap${i + 1}Released`,
      lifted: `tap${i + 1}Lifted`,
      approaching: `tap${i + 1}Approach`,
    }),
  );
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<string>> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: strokes.flatMap(
        (stroke: IStroke, i: number): IAutoMovieMotionHumanPhases.IPhase[] => [
          {
            name: stroke.approaching,
            length: stroke.approach,
            fixed: true,
            event: false,
          },
          { name: stroke.landed, length: stroke.dwell, fixed: true },
          { name: stroke.released, length: stroke.lift, fixed: true },
          {
            name: stroke.lifted,
            length: i === strokes.length - 1 ? settle : 0,
            fixed: true,
          },
        ],
      ),
    });
  if (!clock.success) return clock;
  const phases: typeof clock.value = clock.value;
  const last: IStroke = strokes.at(-1)!;
  const prepared: ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> =
    held === undefined
      ? prepareTextThumbs(context, {
          clocks: [phases],
          operands: SIDES.map((
            side: AutoMovieHumanSide,
          ): IAutoMovieMotionHumanPartHandSequence => ({
            type: "handSequence",
            get props(): IAutoMovieMotionHumanPartHandSequence["props"] {
              return { side, keys: thumbKeys(strokes, side), back: "end" };
            },
          })),
          decisive: last.landed,
          get interrupts(): ReturnType<typeof recoveredCuts> {
            return recoveredCuts(last.lifted);
          },
        })
      : HELD_TEXT(context, {
          clocks: [phases],
          decisive: last.landed,
          // The entered base is prepared before this live list is read.
          get tails(): readonly (readonly IAutoMovieMotionHumanAuthoring.IPartOutcome[])[] {
            return [prepareHeldText(context, held, phases, strokes)];
          },
          get interrupts(): ReturnType<typeof recoveredCuts> {
            return recoveredCuts(last.lifted);
          },
        });
  return clock.warnings === undefined
    ? prepared
    : {
        ...prepared,
        warnings: [...clock.warnings, ...(prepared.warnings ?? [])],
      };
}
