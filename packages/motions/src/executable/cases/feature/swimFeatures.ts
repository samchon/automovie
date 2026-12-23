import type {
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanSwim,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanAquatic } from "../../../templates/activity/sport/AutoMovieMotionHumanAquatic";
import { AutoMovieMotionHumanSwimming } from "../../../templates/activity/sport/AutoMovieMotionHumanSwimming";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * A swim of three cycles on a water plane reaches each cycle's event in turn
 * and ends immersed.
 */
export function swimFeatures(): readonly IMotionFeatureCase[] {
  const single = <P extends object>(
    name: string,
    template: (params: P) => IAutoMovieMotionHumanPlay,
    params: P,
    promises: readonly IMotionFeaturePromise[] = [],
  ): IMotionFeatureCase => ({
    name,
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: name,
      location: here(),
      ...template(params),
    }),
    promises: [{ type: "end", base: "immersed" }, ...promises],
  });
  return [
    ...KINDS.map(
      (kind): IMotionFeatureCase => ({
        name: `swim-${kind}`,
        location: here(),
        performers: [{ subject: "a", body: "m-average" }],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "swim",
          location: here(),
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
        location: here(),
        performers: [{ subject: "a", body: "m-average" }],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "swim",
          location: here(),
          ...AutoMovieMotionHumanAquatic.surfaceInPlace({ kind, water: WATER, cycles: 2 }),
        }),
        promises: [{ type: "end", base: "immersed" }],
      }),
    ),
    single("swim-tread-water", AutoMovieMotionHumanAquatic.treadWater, {
      water: WATER,
      cycles: 2,
    }, [
      // The first cycle leads into the kick; the second one is judged.
      {
        type: "height",
        bones: ["head"],
        minimum: WATER,
        during: { type: "between", from: "cycle2", to: "relax" },
      },
      // One knee is straightest while the other is most bent (Oliveira,
      // University of Edinburgh, 1842/15782, Figure 5.1: 38 and 138 degrees).
      { type: "bend", bone: "leftLowerLeg", axis: "flexion", maximum: 90, during: { type: "at", instants: ["cycle2"] } },
      { type: "bend", bone: "rightLowerLeg", axis: "flexion", minimum: 90, during: { type: "at", instants: ["cycle2"] } },
      { type: "bend", bone: "leftLowerLeg", axis: "flexion", minimum: 90, during: { type: "at", instants: [HALF_KICK] } },
      { type: "bend", bone: "rightLowerLeg", axis: "flexion", maximum: 90, during: { type: "at", instants: [HALF_KICK] } },
    ]),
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

/** Halfway through the second kick. */
const HALF_KICK: IMotionFeatureCase.Instant = { type: "share", from: "cycle2", to: "relax", share: 0.5 };

/** The water plane's height, metres. */
const WATER: number = 1.2;
