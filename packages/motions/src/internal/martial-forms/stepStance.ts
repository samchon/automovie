import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPartFootwork,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import type { IStanceStep } from "./IStanceStep";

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
