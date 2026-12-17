import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import type { AutoMovieMotionHumanFingerActs } from "../../templates/interaction/handling/AutoMovieMotionHumanFingerActs";
import { actWithHolder } from "../prop-custody/actWithHolder";
import { SIDES } from "../reference-frames/SIDES";
import type { IStroke } from "./IStroke";
import { THUMB_TEXT } from "./THUMB_TEXT";
import { recoveredCuts } from "./recoveredCuts";
import { thumbKeys } from "./thumbKeys";

/** Tap the keys with both thumbs, or with one while the other hand holds the screen. */
export function fingerActsText(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanFingerActs.IText>,
): ReturnType<typeof THUMB_TEXT> {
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
  const first: IStroke = strokes[0]!;
  const last: IStroke = strokes.at(-1)!;
  return THUMB_TEXT(context, {
    timing: {
      phases: [
        ...strokes.flatMap((stroke: IStroke): IAutoMovieMotionHumanPhases.IPhase[] => [
          {
            name: stroke.approaching,
            length: stroke.approach,
            fixed: true,
            event: false,
          },
          { name: stroke.landed, length: stroke.dwell, fixed: true },
          { name: stroke.released, length: stroke.lift, fixed: true },
          { name: stroke.lifted, length: stroke === last ? settle : 0, fixed: true },
        ]),
      ],
    },
    groups: [
      held === undefined
        ? SIDES.map(typing)
        : [...holding(held, first.side), typing(first.side)],
    ],
    decisive: last.landed,
    interrupts: recoveredCuts(last.lifted),
  });

  /** One thumb's taps, its digits back at their entered angles by the end. */
  function typing(side: AutoMovieHumanSide): IAutoMovieMotionHumanOperand {
    return {
      type: "handSequence",
      props: { side, keys: thumbKeys(strokes, side), back: "end" },
    };
  }

  /** One hand keeps the device while the other wrist stays before its screen. */
  function holding(
    { prop, screen, wrist, move }: AutoMovieMotionHumanFingerActs.IHeldText,
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanOperand[] {
    return [
      actWithHolder(prop, undefined, (holder: AutoMovieHumanSide) =>
        move === undefined
          ? {
              type: "custodyCarry",
              props: { prop, sides: [holder], start: "start", end: "end" },
            }
          : {
              type: "custodyMove",
              props: {
                prop,
                lead: holder,
                frame: move.frame,
                path: [{ time: last.landed, pose: move.pose }],
              },
            }),
      {
        type: "reachArm",
        props: {
          side,
          stages: [
            {
              type: "goal",
              goal: {
                effector: { type: "hand", side, surface: "wrist" },
                target: {
                  type: "offset",
                  of: { type: "site", entity: prop, site: screen },
                  transform: wrist,
                },
                align: "frame",
              },
              start: first.landed,
              end: last.lifted,
            },
          ],
          back: "end",
        },
      },
    ];
  }
}
