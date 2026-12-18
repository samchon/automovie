import type { IAutoMovieMotionHumanSwim } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanAquatic } from "../../../templates/activity/sport/AutoMovieMotionHumanAquatic";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A swim of three cycles on a water plane reaches each cycle's event in turn
 * and ends immersed.
 */
export function swimFeatures(): readonly IMotionFeatureCase[] {
  return KINDS.map(
    (kind): IMotionFeatureCase => ({
      name: `swim-${kind}`,
      performers: [{ subject: "a", body: "m-average" }],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "swim",
        template: AutoMovieMotionHumanAquatic.swim,
        params: { kind, water: WATER, count: 3 },
      }).node,
      promises: [
        { type: "order", instants: ["cycle1", "cycle2", "cycle3"] },
        { type: "end", base: "immersed" },
      ],
    }),
  );
}

/** The swims. */
const KINDS = [
  "treadWater",
  "frontCrawl",
] as const satisfies readonly IAutoMovieMotionHumanSwim.Kind[];

/** The water plane's height, metres. */
const WATER: number = 1.2;
