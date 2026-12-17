import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartContact,
  IAutoMovieMotionHumanPartPressSites,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { AutoMovieMotionHumanFoot } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { PLAY_ACTION } from "./PLAY_ACTION";
import type { PlayPhase } from "./PlayPhase";

/** Play a score on an instrument that a stand or the player's body supports. */
export function prepareHumanPlay(
  context: IAutoMovieMotionHumanActionContext<unknown>,
  { duration, pedal, support, ...passage }: IAutoMovieMotionHumanPlay,
): ReturnType<typeof PLAY_ACTION> {
  const score: IAutoMovieMotionHumanPartPressSites<"start"> =
    AutoMovieMotionHumanHand.voice({ ...passage, start: "start", time: "start" });
  const { target, side, digit }: IAutoMovieMotionHumanPartPressSites.IContact<"start"> =
    score.props.contacts[0]!;
  return PLAY_ACTION(context, {
    timing: {
      phases: [
        {
          name: "approach",
          // As long as the performer takes to press the first place from rest.
          length: {
            type: "operation",
            operation: {
              type: "pressSites",
              props: {
                contacts: [
                  {
                    target,
                    ...(side === undefined ? {} : { side }),
                    ...(digit === undefined ? {} : { digit }),
                  },
                ],
                start: "start",
              },
            },
            end: "press1",
          },
          event: false,
        },
        {
          name: "play",
          length: { type: "operation", operation: score },
          fixed: true,
        },
        {
          name: "recover",
          length: duration === undefined
            ? AutoMovieMotionHumanPhases.pause("brief")
            : { type: "at", time: duration },
          event: false,
          fixed: true,
        },
      ],
    },
    groups: [[
      AutoMovieMotionHumanHand.voice<PlayPhase | "start" | "end">({
        ...passage,
        start: "start",
        time: "play",
        end: "end",
      }),
      ...(support === undefined ? [] : [declareSupport(passage.instrument.prop, support)]),
      ...(pedal === undefined ? [] : [AutoMovieMotionHumanFoot.pedal(pedal)]),
    ]],
  });
}

/** The instrument's rim on a thigh, or its strap on a shoulder. */
function declareSupport(
  instrument: string,
  support: IAutoMovieMotionHumanPlay.ISupport,
): IAutoMovieMotionHumanPartContact<"start" | "end"> {
  const side: AutoMovieHumanSide = support.side;
  return {
    type: "contact",
    props: {
      part: support.type === "lap"
        ? side === "left" ? "leftUpperLeg" : "rightUpperLeg"
        : "chest",
      kind: "bear",
      support: support.type === "lap"
        ? { kind: "prop", subject: instrument, point: support.site }
        : { kind: "prop", subject: support.strap, point: support.shoulder },
      start: "start",
      end: "end",
    },
  };
}
