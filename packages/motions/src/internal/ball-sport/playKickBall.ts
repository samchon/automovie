import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanKickBall,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanWeapon } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanWeapon";
import { performLayered } from "../layered-action/performLayered";
import { ballBack } from "./ballBack";
import { ballLine } from "./ballLine";
import { sendBall } from "./sendBall";

/** Draw the leg back, drive the instep through a lying ball and return. */
export function playKickBall(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKickBall.IParams>,
): ReturnType<typeof performLayered> {
  const {
    ball,
    foot = "right",
    target,
    backswing,
    followThrough,
    recovery,
    speed,
    lift,
    manner,
  }: IAutoMovieMotionHumanKickBall.IParams = context.params;
  const line: IAutoMovieMotionFrameTarget = ballLine(ball, target);
  const effector = { type: "foot", side: foot, point: "instep" } as const;
  return performLayered<
    "start" | "backswing" | "strokeStart" | "stroke" | "strokeEnd" | "end"
  >(context, {
    family: "kickBall",
    decisive: "stroke",
    timing: {
      phases: [
        { name: "backswing", length: backswing, event: false },
        // Wesson 2002, as cited by Kapidžić et al. 2014, J Hum Kinet 42:81.
        { name: "strokeStart", length: 0.1 },
        { name: "stroke", length: followThrough },
        { name: "strokeEnd", length: recovery },
      ],
      names: { start: "ready", end: "relax" },
      ...(manner === undefined ? {} : { manner }),
    },
    limbs: [
      AutoMovieMotionHumanWeapon.strike({
        limb: `${foot}Leg`,
        effector,
        target: ballBack(ball, line, {
          // The foot inclines 50 degrees inward (Asai et al., WCSF 2023, O114).
          // Its toe-down pitch follows the 30-degree setup of Sasadai et al.
          // (P-239, Table 1), which measured ankle flexion.
          facing: {
            z: { x: 0, y: 0, z: 1 },
            y: { x: foot === "right" ? 0.766 : -0.766, y: -0.643, z: 0 },
          },
          pitch: -30,
        }),
        // Along the line, in the pitched foot's frame.
        through: { x: 0, y: -0.5, z: 0.866 },
        outcome: { type: "land" },
        peak: FOOT_PEAK,
        // The foot peaks about 0.01 s before contact (Shan and Zhang 2011).
        impact: 1,
        start: "start",
        time: "stroke",
        end: "end",
        // The knee points a thigh's length ahead of the hip, the shank behind.
        windup: {
          bend: {
            type: "pole",
            target: {
              type: "proportional",
              of: { type: "link", link: `${foot}UpperLeg` },
              axes: "heading",
              z: { shares: { thigh: 1 } },
            },
          },
        },
        // The support knee bends into the kick (Augustus et al. 2017, PMID
        // 26954358).
        recourse: ["lower"],
      }),
    ],
    effects: sendBall({ ball, line, speed, lift, effector, time: "stroke" }),
  });
}

/** The kicking foot's speed at the ball. */
const FOOT_PEAK: IAutoMovieMotionHumanVariation.IRange = {
  key: "kickBall.footPeak",
  novice: 13.6,
  elite: 20.3,
  unit: "m/s",
  axis: "speed",
  source: {
    type: "cited",
    citation:
      "Kapidžić et al. 2014 (youth, 13.60 m/s) and Levanon and Dapena 1998 (skilled, 20.3 m/s): the instep kick's foot speed at contact",
  },
};
