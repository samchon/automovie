import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanForehand,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanWeapon } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanWeapon";
import { performLayered } from "../layered-action/performLayered";
import { actWithHolder } from "../prop-custody/actWithHolder";
import { ballBack } from "./ballBack";
import { ballLine } from "./ballLine";
import { sendBall } from "./sendBall";

type Instant =
  | "start"
  | "backswing"
  | "strokeStart"
  | "stroke"
  | "strokeEnd"
  | "end";

/** Draw the racket back, drive its face through a live ball and return. */
export function playForehand(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanForehand.IParams>,
): ReturnType<typeof performLayered> {
  const {
    tool,
    ball,
    target,
    impact,
    recovery,
    speed,
    lift,
    hand,
  }: IAutoMovieMotionHumanForehand.IParams = context.params;
  function byHolder(
    act: (side: AutoMovieHumanSide) => IAutoMovieMotionHumanOperand<Instant>,
  ): IAutoMovieMotionHumanOperand<Instant> {
    return actWithHolder(tool, hand, act);
  }
  const line: IAutoMovieMotionFrameTarget = ballLine(ball, target);
  const effector = { type: "held", prop: tool, site: "face" } as const;
  return performLayered<Instant>(context, {
    family: "forehand",
    decisive: "stroke",
    timing: {
      phases: [
        {
          name: "backswing",
          length: { type: "split", of: impact, lead: SWING, take: "rest" },
          fixed: true,
          event: false,
        },
        {
          name: "strokeStart",
          length: { type: "split", of: impact, lead: SWING, take: "lead" },
          fixed: true,
        },
        // The head runs on 0.065 s past impact (Landlinger et al. 2010, Table 2).
        { name: "stroke", length: 0.065, fixed: true },
        { name: "strokeEnd", length: recovery },
      ],
      names: { start: "ready", end: "relax" },
    },
    limbs: [
      byHolder((side) =>
        AutoMovieMotionHumanWeapon.strike({
          limb: `${side}Arm`,
          effector,
          // The racket lies level across the line, its handle toward the body.
          target: ballBack(ball, line, {
            facing: {
              z: { x: side === "right" ? 1 : -1, y: 0, z: 0 },
              y: { x: 0, y: 0, z: -1 },
            },
          }),
          outcome: { type: "land" },
          peak: RACKET_PEAK,
          // The head peaks 0.002 to 0.003 s before impact (Landlinger et al.
          // 2010).
          impact: 1,
          start: "start",
          time: "stroke",
          end: "end",
        })),
      byHolder((side) =>
        AutoMovieMotionHumanCustody.prepareCarry({
          prop: tool,
          sides: [side],
          start: "start",
          end: "end",
        })),
    ],
    effects: sendBall({ ball, line, speed, lift, effector, time: "stroke" }),
  });
}

/**
 * Seconds from the racket's first movement toward the net to impact: 0.256 for
 * youth players and 0.259 for professionals (Landlinger et al. 2010, J Sports
 * Sci Med 9:643, Table 2).
 */
const SWING = 0.26;

/** The racket head's peak horizontal speed, fed balls at 20 m/s. */
const RACKET_PEAK: IAutoMovieMotionHumanVariation.IRange = {
  key: "forehand.racquetPeak",
  novice: 31.1,
  elite: 33.1,
  unit: "m/s",
  axis: "speed",
  source: {
    type: "cited",
    citation:
      "Landlinger et al. 2010, Table 1 (high-performance youth 31.1 m/s, ATP professionals 33.1 m/s): the forehand's peak horizontal racquet head speed",
  },
};
