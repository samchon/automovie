import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanOperand,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPose } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { actBySide } from "./actBySide";

/**
 * The fighting stance of the IBA coaching manual, pp. 34 to 39: 1.2 shoulder
 * widths long with each foot on its hip's track, both knees flexed 32 degrees
 * within the coached 25 to 45, the body turned 30 degrees, the chin tucked about
 * 12, the lead toe 15 degrees toward the body's turn and the rear toe 45 out.
 */
const STANCE = {
  length: 1.2,
  knee: 32,
  turn: 30,
  tuck: 12,
  leadToe: 15,
  rearToe: 45,
} as const;

/** State the stance's footfalls, the chin's tuck and the body's turn. */
export function declareGuardStance<Instant extends string>(
  props: IAutoMovieMotionHumanGuard.ITake<Instant>,
): readonly IAutoMovieMotionHumanOperand<Instant>[] {
  function bySide(
    act: (lead: AutoMovieHumanSide) => IAutoMovieMotionHumanOperand<Instant>,
  ): IAutoMovieMotionHumanOperand<Instant> {
    return props.lead === undefined
      ? actBySide({ type: "stance", foot: "lead" }, act)
      : act(props.lead);
  }
  return [
    bySide((lead) => {
      function step(
        side: AutoMovieHumanSide,
        leave: Instant,
        time: Instant,
      ): IAutoMovieMotionHumanBase.IFootfall<Instant> {
        const leads: boolean = side === lead;
        const toe: number = leads ? STANCE.leadToe : STANCE.rearToe;
        return {
          side,
          leave,
          time,
          point: "sole",
          // A foot within a centimetre of its place already stands there.
          stay: 0.01,
          target: {
            type: "proportional",
            of: { type: "root" },
            axes: "stance",
            ...(props.facing === undefined ? {} : { toward: props.facing }),
            x: { shares: { hipHalfWidth: side === "left" ? 1 : -1 } },
            z: {
              shares: {
                shoulderHalfWidth: leads ? STANCE.length : -STANCE.length,
              },
            },
            yaw: lead === "left" ? -toe : toe,
          },
        };
      }
      return AutoMovieMotionHumanBase.footwork({
        start: props.start,
        end: props.holdEnd,
        steps: [
          step(lead === "left" ? "right" : "left", props.start, props.time),
          step(lead, props.time, props.end),
        ],
        sink: [
          { time: props.end, depth: { type: "knee", degrees: STANCE.knee } },
          { time: props.holdEnd, depth: { type: "knee", degrees: STANCE.knee } },
        ],
      });
    }),
    AutoMovieMotionHumanPose.add({
      start: props.start,
      end: props.holdEnd,
      rise: { start: props.start, end: props.end },
      fall: 0,
      angles: { neck: [STANCE.tuck, 0, 0] },
    }),
    bySide((lead) =>
      AutoMovieMotionHumanTrunk.turn({
        start: props.start,
        end: props.holdEnd,
        rise: { start: props.start, end: props.end },
        fall: 0,
        by: {
          type: "yaw",
          degrees: lead === "left" ? -STANCE.turn : STANCE.turn,
        },
        righting: true,
      })),
  ];
}
