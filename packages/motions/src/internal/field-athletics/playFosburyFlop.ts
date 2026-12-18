import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionHumanClearance } from "../../primitives/human/authoring/contact/AutoMovieMotionHumanClearance";
import { AutoMovieMotionHumanFlight } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import type { AutoMovieMotionHumanSport } from "../../templates/activity/sport/AutoMovieMotionHumanSport";
import type { performLayered } from "../layered-action/performLayered";
import { playLaunchedFall } from "./playLaunchedFall";

/** Jump off one foot, arch over a bar and sink into the mat on the back. */
export function playFosburyFlop(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanSport.IFosburyFlop>,
): ReturnType<typeof performLayered> {
  const {
    takeoffFoot,
    push,
    velocity,
    twists,
    to,
    bar,
    mat,
    frequency,
    travel,
    absorb,
  }: AutoMovieMotionHumanSport.IFosburyFlop = context.params;
  return playLaunchedFall(context, {
    family: "fosburyFlop",
    feet: takeoffFoot,
    push,
    launch: velocity,
    settle: absorb,
    arrives: true,
    turns: {
      // A half twist turns the side axis about, so the quarter turn tips forward.
      somersaults: twists === 0 ? -0.25 : 0.25,
      twists,
    },
    shape: "arch",
    land: to ?? mat,
    ...(to === undefined ? { landingPlacement: "height" } : {}),
    arrival: [
      AutoMovieMotionHumanFlight.land<"touchdown" | "end">({
        time: "touchdown",
        end: "end",
        feet: "back",
        on: { kind: "prop", subject: mat.entity, point: mat.site },
        give: { type: "cushion", frequency, travel },
      }),
      AutoMovieMotionHumanClearance.keep({
        regions: [
          "headBack",
          "upperBack",
          "lowerBack",
          "seat",
          "calfLeft",
          "calfRight",
          "heelLeft",
          "heelRight",
        ],
        obstacle: { type: "entity", entity: bar },
        start: "flight",
        end: "touchdown",
      }),
    ],
  });
}
