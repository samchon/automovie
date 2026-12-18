import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanQuantity,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPose } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { actBySide } from "./actBySide";
import { GUARD_STANCE_RANGES as RANGES } from "./GUARD_STANCE_RANGES";

/**
 * The feet of the IBA coaching manual's stance, pp. 34 to 39, degrees: the lead
 * toe toward the body's turn and the rear toe out.
 */
const TOES = { lead: 15, rear: 45 } as const;

/** Both knees' flexion in the stance. */
const KNEE: IAutoMovieMotionHumanQuantity = {
  type: "range",
  range: RANGES.knee,
};

/** The body's turn behind a left lead, to the performer's right. */
const TURN_RIGHT: IAutoMovieMotionHumanVariation.IRange = {
  ...RANGES.turn,
  novice: -RANGES.turn.novice,
  elite: -RANGES.turn.elite,
};

/**
 * State the stance's footfalls, each foot on its hip's track, the knees' bounce
 * while it is held, the chin's tuck and the body's turn.
 */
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
        const toe: number = leads ? TOES.lead : TOES.rear;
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
              shares: { shoulderHalfWidth: leads ? 1 : -1 },
              factor: RANGES.length,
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
          { time: props.end, depth: { type: "knee", degrees: KNEE } },
          { time: props.holdEnd, depth: { type: "knee", degrees: KNEE } },
        ],
        bounce: {
          start: props.end,
          end: props.holdEnd,
          share: { type: "range", range: RANGES.bounce },
          rate: { type: "range", range: RANGES.rate },
        },
      });
    }),
    AutoMovieMotionHumanPose.add({
      start: props.start,
      end: props.holdEnd,
      rise: { start: props.start, end: props.end },
      fall: 0,
      angles: { neck: [RANGES.tuck, 0, 0] },
    }),
    bySide((lead) =>
      AutoMovieMotionHumanTrunk.turn({
        start: props.start,
        end: props.holdEnd,
        rise: { start: props.start, end: props.end },
        fall: 0,
        by: {
          type: "yaw",
          degrees: {
            type: "range",
            range: lead === "left" ? TURN_RIGHT : RANGES.turn,
          },
        },
        righting: true,
      })),
  ];
}
