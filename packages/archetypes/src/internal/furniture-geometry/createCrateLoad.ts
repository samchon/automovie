import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLoad } from "../../models/furniture/AutoMovieArchetypeLoad";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { LOAD_COLORS } from "./LOAD_COLORS";
import { LOAD_CRATE_BUILD } from "./LOAD_CRATE_BUILD";
import { declareCrate } from "./declareCrate";
import { declareLoad } from "./declareLoad";

/** An open crate, held through a hole under the lip of either end. */
export function createCrateLoad(
  params: AutoMovieArchetypeLoad.ICrateParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeLoad.Affordance, Dimension> {
  const build = { ...LOAD_CRATE_BUILD, ...params.build };
  const { wall, hole } = build;
  const endWalls = scaled<never>(2, wall);
  const hold = (part: string) => ({
    part,
    align: { y: "max", z: "max" },
    axes: "model",
    offset: { y: scaled<never>(-1, hole.drop) },
  }) as const;
  return declareLoad(params, seed, {
    name: "crate",
    ...declareCrate({ ...build, color: params.color ?? LOAD_COLORS.crate }),
    limits: {
      length: [endWalls, "The ends stand apart."],
      height: [
        sum<never>(wall, sum<never>(hole.drop, hole.height)),
        "The grip holes lie under the top lip and over the floor.",
      ],
      depth: [
        sum<never>(hole.width, endWalls),
        "The ends are wider than their grip holes.",
      ],
      mass: "Weighed crate.",
    },
    load: {
      required: true,
      minimum: 0,
      maximum: null,
      unit: "kg",
      source: "Weighed contents of the crate.",
    },
    holds: { left: hold("end-left"), right: hold("end-right") },
    held: hole.width,
    mass: sum(quantity<Dimension>("mass"), quantity<Dimension>("load")),
    acoustic: "wood",
  });
}

type Dimension = AutoMovieArchetypeLoad.Dimension;
