import type {
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanPour,
} from "@automovie/interface";

import { POUR } from "./POUR";

/** Hold a vessel's lip over a receiver's mouth, tip the vessel about it and right it. */
export function prepareHumanPour(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPour.IParams>,
): ReturnType<typeof POUR> {
  const { source, target, hand = "right", tilt, gap, timing }: IAutoMovieMotionHumanPour.IParams =
    context.params;
  const lip: IAutoMovieMotionHumanEffectorHeld = {
    type: "held",
    prop: source,
    site: "lip",
  };
  const mouth: IAutoMovieMotionFrameTargetSite = {
    type: "site",
    entity: target,
    site: "mouth",
  };
  // Level above the mouth, with the lip facing the way it faces in the hand.
  const above: IAutoMovieMotionFrameTargetProportional = {
    type: "proportional",
    of: { type: "site", entity: source, site: "lip" },
    axes: "heading",
    x: { from: mouth },
    y: { from: mouth, metres: gap },
    z: { from: mouth },
  };
  const upright: IAutoMovieMotionHumanEffectorGoal = {
    effector: lip,
    target: above,
    align: "frame",
    freedom: { type: "fixed" },
    track: "frozen",
  };
  return POUR(context, {
    timing: {
      phases: [
        { name: "approachStart", length: timing.approach },
        { name: "tipStart", length: timing.tip },
        { name: "flowStart", length: timing.flow },
        { name: "flowEnd", length: timing.right },
        { name: "retreatStart", length: timing.retreat },
      ],
    },
    operands: [
      {
        type: "reachArm",
        props: {
          side: hand,
          stages: [
            { type: "goal", goal: upright, start: "tipStart" },
            {
              type: "goal",
              goal: { ...upright, target: { ...above, pitch: tilt } },
              start: "flowStart",
              end: "flowEnd",
            },
            { type: "goal", goal: upright, start: "retreatStart" },
          ],
          back: "end",
        },
      },
      {
        type: "custodyCarry",
        props: { prop: source, sides: [hand], start: "start", end: "end" },
      },
    ],
  });
}
