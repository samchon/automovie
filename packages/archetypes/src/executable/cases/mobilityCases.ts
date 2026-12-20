import { MOBILITY_INPUTS } from "./internal/MOBILITY_INPUTS";
import { AutoMovieArchetypeAxillaryCrutch } from "../../models/props/equipment/AutoMovieArchetypeAxillaryCrutch";
import { AutoMovieArchetypeCane } from "../../models/props/equipment/AutoMovieArchetypeCane";
import { AutoMovieArchetypeCrutch } from "../../models/props/equipment/AutoMovieArchetypeCrutch";
import { AutoMovieArchetypeInfusionStand } from "../../models/props/equipment/AutoMovieArchetypeInfusionStand";
import { AutoMovieArchetypeLongCane } from "../../models/props/equipment/AutoMovieArchetypeLongCane";
import { AutoMovieArchetypeMobilityAid } from "../../models/props/equipment/AutoMovieArchetypeMobilityAid";
import { AutoMovieArchetypeWalker } from "../../models/props/equipment/AutoMovieArchetypeWalker";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

/** The model's lowest point is on the floor it stands on. */
const STANDING: IArchetypePromise = {
  name: "the model stands at height zero",
  read: {
    type: "distance",
    from: { at: {} },
    to: { parts: null, align: { y: "min" } },
    along: "y",
  },
  equals: 0,
  within: 1e-9,
};

/** The model spans one of its own dimensions along one axis. */
function measures(
  along: "x" | "y" | "z",
  dimension: string,
): IArchetypePromise {
  return {
    name: `the model spans its ${dimension} along ${along}`,
    read: { type: "extent", along },
    equals: { read: { type: "dimension", id: dimension } },
    within: 1e-9,
  };
}

/** A site stands a share of one dimension above the floor, shifted by a length. */
function stands(
  site: string,
  dimension: string,
  times: number = 1,
  plus: number = 0,
): IArchetypePromise {
  return {
    name: `the ${site} stands at its place up the ${dimension}`,
    read: { type: "distance", from: { at: {} }, to: { site }, along: "y" },
    equals: { read: { type: "dimension", id: dimension }, times, plus },
    within: 1e-9,
  };
}

/** The facts that make each walking support right. */
export const mobilityCases: Readonly<Record<string, IArchetypeCase>> = {
  "mobility-forearm-crutch": {
    create: () => AutoMovieArchetypeCrutch.create({ location: { file: "src/executable/cases/mobilityCases.ts", line: 56, column: 19 }, ...MOBILITY_INPUTS.Crutch }, 1),
    promises: [
      STANDING,
      stands("grip", "height"),
      {
        name: "the forearm cuff stands well above the hand",
        read: {
          type: "distance",
          from: { site: "grip" },
          to: { site: "cuff" },
          along: "y",
        },
        least: 0.15,
        within: 1e-9,
      },
    ],
  },
  "mobility-axillary-crutch": {
    create: () => AutoMovieArchetypeAxillaryCrutch.create({ location: { file: "src/executable/cases/mobilityCases.ts", line: 74, column: 19 }, ...MOBILITY_INPUTS.AxillaryCrutch }, 1),
    promises: [
      STANDING,
      measures("y", "length"),
      stands("pad", "length"),
      stands("grip", "gripHeight"),
    ],
  },
  "mobility-long-cane": {
    create: () => AutoMovieArchetypeLongCane.create({ location: { file: "src/executable/cases/mobilityCases.ts", line: 83, column: 19 }, ...MOBILITY_INPUTS.LongCane }, 1),
    promises: [
      STANDING,
      measures("y", "length"),
      stands("grip", "length", 1, -MOBILITY_INPUTS.LongCane.gripLength / 2),
    ],
  },
  "mobility-cane": {
    create: () => AutoMovieArchetypeCane.create({ location: { file: "src/executable/cases/mobilityCases.ts", line: 91, column: 19 }, ...MOBILITY_INPUTS.cane }, 1),
    promises: [STANDING, measures("y", "height")],
  },
  "mobility-dispatch-cane": {
    create: () => AutoMovieArchetypeMobilityAid.create({ location: { file: "src/executable/cases/mobilityCases.ts", line: 95, column: 19 }, ...MOBILITY_INPUTS.cane }, 1),
    promises: [STANDING, measures("y", "height")],
  },
  "mobility-walker": {
    create: () => AutoMovieArchetypeWalker.create({ location: { file: "src/executable/cases/mobilityCases.ts", line: 99, column: 19 }, ...MOBILITY_INPUTS.walker }, 1),
    promises: [
      STANDING,
      measures("x", "width"),
      measures("y", "height"),
      measures("z", "depth"),
      {
        name: "the left grip is on the user's left",
        read: {
          type: "distance",
          from: { site: "rightGrip" },
          to: { site: "leftGrip" },
          along: "x",
        },
        least: 0.3,
        within: 1e-9,
      },
    ],
  },
  "mobility-junior-walker": {
    create: () => AutoMovieArchetypeWalker.create({ location: { file: "src/executable/cases/mobilityCases.ts", line: 119, column: 19 }, ...MOBILITY_INPUTS.walker, model: "junior" }, 1),
    promises: [STANDING, measures("x", "width"), measures("y", "height")],
  },
  "mobility-infusion-stand": {
    create: () => AutoMovieArchetypeInfusionStand.create({ location: { file: "src/executable/cases/mobilityCases.ts", line: 123, column: 19 }, ...MOBILITY_INPUTS.infusionStand }, 1),
    promises: [STANDING, measures("y", "height"), stands("hook", "height")],
  },
};
