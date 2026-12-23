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
import { refusalCases } from "./internal/refusalCases";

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

/** A child's forearm crutch of an author's sizes. */
function ownCrutch(change: Partial<AutoMovieArchetypeCrutch.IParams>) {
  return AutoMovieArchetypeCrutch.create({
    location: { file: "src/executable/cases/mobilityCases.ts", line: 56, column: 10 },
    ...MOBILITY_INPUTS.Crutch,
    height: 0.78,
    rise: 0.17,
    handleLength: 0.09,
    handleDiameter: 0.03,
    cuffDiameter: 0.07,
    mass: 0.4,
    ...change,
  });
}

/** A cane whose red foot is longer than usual. */
function ownLongCane(change: Partial<AutoMovieArchetypeLongCane.IParams>) {
  return AutoMovieArchetypeLongCane.create({
    location: { file: "src/executable/cases/mobilityCases.ts", line: 71, column: 10 },
    ...MOBILITY_INPUTS.LongCane,
    foot: 0.4,
    ...change,
  });
}

/** A child's underarm crutch. */
function childCrutch(change: Partial<AutoMovieArchetypeAxillaryCrutch.IParams>) {
  return AutoMovieArchetypeAxillaryCrutch.create({
    location: { file: "src/executable/cases/mobilityCases.ts", line: 81, column: 10 },
    ...MOBILITY_INPUTS.AxillaryCrutch,
    length: 0.9,
    diameter: 0.018,
    gripLength: 0.09,
    gripHeight: 0.55,
    splitHeight: 0.28,
    railHeight: 0.385,
    padWidth: 0.15,
    mass: 0.6,
    ...change,
  });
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
  "mobility-forearm-crutch-of-an-own-size": {
    create: () => ownCrutch({}),
    promises: [
      STANDING,
      stands("grip", "height"),
      {
        name: "the cuff stands its stated height over the hand",
        read: { type: "distance", from: { site: "grip" }, to: { site: "cuff" }, along: "y" },
        equals: { read: { type: "dimension", id: "rise" } },
        within: 1e-9,
      },
      {
        name: "the hand closes round the stated handle",
        read: { type: "size", site: "grip", of: "aperture" },
        equals: { read: { type: "dimension", id: "handleDiameter" } },
        within: 1e-9,
      },
      {
        name: "the crutch weighs what is stated",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
        within: 1e-9,
      },
    ],
  },
  ...refusalCases(ownCrutch, {
    "mobility-forearm-crutch-without-a-cuff-refused": [
      { cuffDiameter: 0 },
      "Value outside Measured support component.",
    ],
  }),
  "mobility-long-cane-with-a-long-foot": {
    create: () => ownLongCane({}),
    promises: [
      STANDING,
      measures("y", "length"),
      {
        name: "the red foot ends where it is stated",
        read: { type: "distance", from: { at: {} }, to: { parts: ["shaft"], align: { y: "max" } }, along: "y" },
        equals: { read: { type: "dimension", id: "foot" } },
        within: 1e-9,
      },
    ],
  },
  ...refusalCases(ownLongCane, {
    "mobility-long-cane-held-on-its-foot-refused": [
      { foot: 1.1 },
      "The grip clears the red foot.",
    ],
  }),
  "mobility-axillary-crutch-for-a-child": {
    create: () => childCrutch({}),
    promises: [
      STANDING,
      measures("y", "length"),
      stands("pad", "length"),
      stands("grip", "gripHeight"),
      {
        name: "both rails land under the pad",
        read: { type: "extent", along: "z", parts: ["frontRail", "backRail"] },
        most: { read: { type: "dimension", id: "padWidth" } },
      },
    ],
  },
  ...refusalCases(childCrutch, {
    "mobility-axillary-crutch-with-rails-past-its-pad-refused": [
      { padWidth: 0.1 },
      "Both rails land under the pad.",
    ],
    "mobility-axillary-crutch-with-its-handgrip-in-the-fork-refused": [
      { gripHeight: 0.39 },
      "The handgrip clears the fork.",
    ],
    "mobility-axillary-crutch-with-its-handgrip-in-the-pad-refused": [
      { gripHeight: 0.87 },
      "The handgrip clears the pad.",
    ],
  }),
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
