import type { IAutoMovieMotionHumanStretch } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanStretching } from "../../../templates/activity/exercise/AutoMovieMotionHumanStretching";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/** A standing stretch reaches its depth, holds it, then lets go and stands. */
export function stretchFeatures(): readonly IMotionFeatureCase[] {
  return KINDS.map(
    (kind): IMotionFeatureCase => ({
      name: `stretch-${kind}`,
      performers: [{ subject: "a", body: "m-average" }],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "stretch",
        template: AutoMovieMotionHumanStretching.stretch,
        params: { kind, side: "right", hold: 3, depth: "moderate" },
      }).node,
      promises: [
        { type: "order", instants: ["reachEnd", "release"] },
        { type: "end", base: "standing" },
      ],
    }),
  );
}

/** The standing stretches. */
const KINDS = [
  "neckSide",
  "crossBody",
  "overheadSide",
  "calf",
  "quadriceps",
  "tree",
  "warriorOne",
  "warriorTwo",
  "triangle",
] as const satisfies readonly IAutoMovieMotionHumanStretch.Kind[];
