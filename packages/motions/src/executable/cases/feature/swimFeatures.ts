import type {
  IAutoMovieMotionHumanSwim,
  IAutoMovieMotionHumanTemplate,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanAquatic } from "../../../templates/activity/sport/AutoMovieMotionHumanAquatic";
import { AutoMovieMotionHumanSwimming } from "../../../templates/activity/sport/AutoMovieMotionHumanSwimming";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A swim of three cycles on a water plane reaches each cycle's event in turn
 * and ends immersed.
 */
export function swimFeatures(): readonly IMotionFeatureCase[] {
  const single = <P extends object>(
    name: string,
    template: IAutoMovieMotionHumanTemplate<P>,
    params: P,
  ): IMotionFeatureCase => ({
    name,
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      name,
      template,
      params,
    }).node,
    promises: [{ type: "end", base: "immersed" }],
  });
  return [
    ...KINDS.map(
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
    ),
    ...(["frontCrawl", "falter"] as const).map(
      (kind): IMotionFeatureCase => ({
        name: `swim-surface-in-place-${kind}`,
        performers: [{ subject: "a", body: "m-average" }],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          name: "swim",
          template: AutoMovieMotionHumanAquatic.surfaceInPlace,
          params: { kind, water: WATER, cycles: 2 },
        }).node,
        promises: [{ type: "end", base: "immersed" }],
      }),
    ),
    single("swim-tread-water", AutoMovieMotionHumanAquatic.treadWater, {
      water: WATER,
      cycles: 2,
    }),
    single("swim-floating", AutoMovieMotionHumanAquatic.floating, {
      water: WATER,
      cycles: 2,
    }),
    single("swim-butterfly", AutoMovieMotionHumanSwimming.butterfly, {
      water: WATER,
      cycles: 2,
    }),
    single("swim-immersed-float", AutoMovieMotionHumanSwimming.immersed, {
      water: { surface: WATER },
      duration: 1,
    }),
    single("swim-immersed-breaststroke", AutoMovieMotionHumanSwimming.immersed, {
      water: { surface: WATER },
      duration: 1,
      stroke: "breaststroke",
    }),
  ];
}

/** The swims. */
const KINDS = [
  "treadWater",
  "frontCrawl",
] as const satisfies readonly IAutoMovieMotionHumanSwim.Kind[];

/** The water plane's height, metres. */
const WATER: number = 1.2;
