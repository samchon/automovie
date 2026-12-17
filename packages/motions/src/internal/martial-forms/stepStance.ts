import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPartFootwork,
  IAutoMovieMotionHumanTrunk,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";

/** A stance stepped into by one foot, held, and stepped out of again. */
export interface IStanceStep {
  /** The foot that steps. */
  lead: AutoMovieHumanSide;

  /** Its place to the left of the standing foot; its entered line when absent. */
  x?: IAutoMovieMotionFrameTargetProportional.IDistance;

  /** Its place ahead of the standing foot; level with its entry when absent. */
  z?: IAutoMovieMotionFrameTargetProportional.IDistance;

  /** How high the step clears the floor, a share of stature. */
  lift: number;

  /** How deep the hips stand in the stance; as deep as the feet need when absent. */
  depth?: IAutoMovieMotionHumanTrunk.Depth;

  /** The shifts of the hips between `ready` and `relax`. */
  weight?: readonly IAutoMovieMotionHumanBase.IWeight<string>[];
}

/** Step into the stance by `ready`, hold it to `relax` and step back by `end`. */
export function stepStance(
  stance: IStanceStep,
): IAutoMovieMotionHumanPartFootwork<string> {
  const { lead, x, z, lift, depth, weight = [] }: IStanceStep = stance;
  const standing: AutoMovieHumanSide = AutoMovieMotionHumanDominance.other(lead);
  return AutoMovieMotionHumanBase.footwork<string>({
    start: "start",
    end: "end",
    lift: { stature: lift },
    steps: [
      {
        side: lead,
        leave: "start",
        time: "ready",
        kept: true,
        target: {
          type: "proportional",
          of: ball(lead),
          axes: "heading",
          ...(x === undefined ? {} : { x: { from: ball(standing), ...x } }),
          ...(z === undefined ? {} : { z: { from: ball(standing), ...z } }),
        },
      },
      {
        side: lead,
        leave: "relax",
        time: "end",
        kept: true,
        target: ball(lead),
      },
    ],
    ...(depth === undefined
      ? {}
      : {
          sink: [
            { time: "ready", depth },
            { time: "relax", depth },
            { time: "end", depth: 0 },
          ],
        }),
    weight: [...weight, { time: "end", side: lead, share: 0 }],
  });
}

/** The ball of a foot where the performer stands. */
function ball(
  side: AutoMovieHumanSide,
): { type: "site"; site: "ballLeft" | "ballRight" } {
  return { type: "site", site: side === "left" ? "ballLeft" : "ballRight" };
}
