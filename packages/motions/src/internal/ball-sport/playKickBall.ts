import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorFoot,
  IAutoMovieMotionHumanKickBall,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanWeapon } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanWeapon";
import { actWithHand } from "../guard-pose/actWithHand";
import { performLayered } from "../layered-action/performLayered";
import { ballBack } from "./ballBack";
import { ballLine } from "./ballLine";
import { sendBall } from "./sendBall";

/** Draw the named or dominant leg back, drive the instep through a lying ball and return. */
export function playKickBall(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKickBall.IParams>,
): ReturnType<typeof performLayered> {
  const {
    ball,
    target,
    backswing,
    followThrough,
    recovery,
    speed,
    lift,
    manner,
  }: IAutoMovieMotionHumanKickBall.IParams = context.params;
  const line: IAutoMovieMotionFrameTarget = ballLine(ball, target);
  const foot: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule =
    context.params.foot ?? { type: "dominant", limb: "foot" };
  function instep(side: AutoMovieHumanSide): IAutoMovieMotionHumanEffectorFoot {
    return { type: "foot", side, point: "instep" };
  }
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
      actWithHand(foot, (side) => AutoMovieMotionHumanWeapon.strike({
        limb: `${side}Leg`,
        effector: instep(side),
        target: ballBack(ball, line, {
          // The foot inclines 50 degrees inward (Asai et al., WCSF 2023, O114).
          // Its toe-down pitch follows the 30-degree setup of Sasadai et al.
          // (P-239, Table 1), which measured ankle flexion.
          facing: {
            z: { x: 0, y: 0, z: 1 },
            y: { x: side === "right" ? 0.766 : -0.766, y: -0.643, z: 0 },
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
              of: { type: "link", link: `${side}UpperLeg` },
              axes: "heading",
              z: { shares: { thigh: 1 } },
            },
          },
        },
        // The support knee bends into the kick (Augustus et al. 2017, PMID
        // 26954358).
        recourse: ["lower"],
      })),
    ],
    effects: sendBall({ ball, line, speed, lift, effector: instep("right"), time: "stroke" })
      .map((sent) => actWithHand(foot, (side) => ({
        ...sent,
        props: { ...sent.props, effector: instep(side) },
      }))),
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
