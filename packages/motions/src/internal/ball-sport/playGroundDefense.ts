import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDive,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { playLaunchedFall } from "../field-athletics/playLaunchedFall";
import type { performLayered } from "../layered-action/performLayered";

/** Push off and slide to a stop on the side of a dive or the hip of a tackle. */
export function playGroundDefense(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanDive.IGoalkeeperDive | IAutoMovieMotionHumanDive.ISlidingTackle
  >,
): ReturnType<typeof performLayered> {
  const p: typeof context.params = context.params;
  const toward: 1 | -1 = p.side === "left" ? 1 : -1;
  return playLaunchedFall(context, {
    family: "lean" in p ? "slidingTackle" : "goalkeeperDive",
    feet: p.feet,
    push: p.push,
    launch: p.velocity,
    settle: p.settle,
    turns:
      "lean" in p
        ? {
            axis: "transverse",
            somersaults: "hipFirst",
            twists: toward * p.lean,
          }
        : { axis: "sagittal", somersaults: toward * 0.25 },
    shape: "straight",
    arrival: [
      AutoMovieMotionHumanBase.slide({
        part: "lean" in p ? `${p.side}Hip` : `${p.side}Side`,
        approach: "flight",
        start: "touchdown",
        end: "end",
        friction: p.friction,
      }),
    ],
  });
}
