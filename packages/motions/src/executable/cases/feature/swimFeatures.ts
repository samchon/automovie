import type {
  IAutoMovieMotionHumanSwim,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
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
    template: (params: P) => Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">,
    params: P,
  ): IMotionFeatureCase => ({
    name,
    location: { file: "packages/motions/src/executable/cases/feature/swimFeatures.ts", line: 22, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: name,
      location: { file: "packages/motions/src/executable/cases/feature/swimFeatures.ts", line: 26, column: 7 },
      ...template(params),
    }),
    promises: [{ type: "end", base: "immersed" }],
  });
  return [
    ...KINDS.map(
      (kind): IMotionFeatureCase => ({
        name: `swim-${kind}`,
        location: { file: "packages/motions/src/executable/cases/feature/swimFeatures.ts", line: 35, column: 9 },
        performers: [{ subject: "a", body: "m-average" }],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "swim",
          location: { file: "packages/motions/src/executable/cases/feature/swimFeatures.ts", line: 39, column: 11 },
          ...AutoMovieMotionHumanAquatic.swim({ kind, water: WATER, count: 3 }),
        }),
        promises: [
          { type: "order", instants: ["cycle1", "cycle2", "cycle3"] },
          { type: "end", base: "immersed" },
        ],
      }),
    ),
    ...(["frontCrawl", "falter"] as const).map(
      (kind): IMotionFeatureCase => ({
        name: `swim-surface-in-place-${kind}`,
        location: { file: "packages/motions/src/executable/cases/feature/swimFeatures.ts", line: 51, column: 9 },
        performers: [{ subject: "a", body: "m-average" }],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "swim",
          location: { file: "packages/motions/src/executable/cases/feature/swimFeatures.ts", line: 55, column: 11 },
          ...AutoMovieMotionHumanAquatic.surfaceInPlace({ kind, water: WATER, cycles: 2 }),
        }),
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
