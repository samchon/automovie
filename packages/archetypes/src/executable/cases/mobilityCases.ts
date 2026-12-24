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
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { partReaches } from "./internal/partReaches";
import { refusalCases } from "./internal/refusalCases";
import { travelEndState } from "./internal/travelEndState";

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

/** A cane for a short walker, of an author's own shaft. */
function ownCane(change: Partial<AutoMovieArchetypeCane.ISpecimenParams>) {
  return AutoMovieArchetypeCane.create({
    location: { file: "src/executable/cases/mobilityCases.ts", line: 98, column: 10 },
    sizes: "specimen",
    height: 0.7,
    diameter: 0.025,
    handleLength: 0.11,
    handleDiameter: 0.028,
    mass: 0.5,
    ...change,
  });
}

/** A narrow frame of an author's own sizes, its right side turned in less. */
function ownWalker(change: Partial<AutoMovieArchetypeWalker.ISpecimenParams>) {
  return AutoMovieArchetypeWalker.create({
    location: { file: "src/executable/cases/mobilityCases.ts", line: 112, column: 10 },
    variant: "standard",
    sizes: "specimen",
    height: 0.7,
    width: 0.5,
    depth: 0.4,
    diameter: 0.022,
    wheelWidth: 0.02,
    wheelDiameter: 0.1,
    mass: 2.4,
    build: { fold: { left: 85, right: 60 } },
    ...change,
  });
}

/** A low stand on four legs with two hooks, an author's own. */
function ownStand(
  change: Partial<AutoMovieArchetypeInfusionStand.ISpecimenParams>,
) {
  return AutoMovieArchetypeInfusionStand.create({
    location: { file: "src/executable/cases/mobilityCases.ts", line: 133, column: 10 },
    sizes: "specimen",
    height: 1.2,
    diameter: 0.03,
    width: 0.5,
    mass: 6,
    build: OWN_STAND,
    ...change,
  });
}

const OWN_STAND: Partial<AutoMovieArchetypeMobilityAid.IStand> = {
  legs: 4,
  castor: 0.05,
  leg: 0.025,
  outer: 0.7,
  inner: 0.02,
  lowest: 0.9,
  highest: 1.5,
  base: 4,
  hooks: 2,
};

/** The published stand, set to 1.8 m. */
const stand = () =>
  AutoMovieArchetypeInfusionStand.create({
    location: { file: "src/executable/cases/mobilityCases.ts", line: 160, column: 3 },
    height: 1.8,
  });

/** The folded sides lie one behind the other. */
const FOLDED: readonly IArchetypePromise[] = [
  {
    name: "one folded side lies clear behind the other",
    read: {
      type: "gap",
      from: ["leftGrip", "legBackLeft"],
      to: ["rightGrip", "legBackRight"],
    },
    least: 0.005,
  },
  {
    name: "the folded frame is half as deep or less",
    read: {
      type: "extent",
      along: "z",
      parts: ["leftGrip", "rightGrip", "legBackLeft", "legBackRight"],
    },
    most: { read: { type: "dimension", id: "depth" }, times: 0.55 },
  },
];

const BOTH_FOLDED = travelEndState({ leftFold: "travel", rightFold: "travel" });

/** Every castor of a stand stays on the floor. */
const castorsDown = (legs: number): readonly IArchetypePromise[] =>
  Array.from({ length: legs }, (_, index) =>
    partReaches(`castor-${index}`, "y", "min", 0, 1e-6),
  );

/** A hand on the top of the stand's inner tube. */
const topAt = (height: number): IArchetypePromise => ({
  name: `the hooks stand at ${height} m`,
  read: { type: "distance", from: { at: {} }, to: { site: "hook" }, along: "y" },
  equals: height,
  within: 1e-9,
});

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
      "handle enters",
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
      "Rail reaches",
    ],
    "mobility-axillary-crutch-with-its-handgrip-in-the-fork-refused": [
      { gripHeight: 0.37 },
      "handgrip enters",
    ],
    "mobility-axillary-crutch-with-its-handgrip-in-the-pad-refused": [
      { gripHeight: 0.87 },
      "handgrip enters",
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
    promises: [
      STANDING,
      MASS_PROMISE,
      measures("y", "height"),
      stands("hook", "height"),
      stands("bagHook0", "height", 1, -0.027),
      ...castorsDown(5),
    ],
  },
  "mobility-infusion-stand-raised": {
    create: stand,
    state: travelEndState("extension"),
    promises: [topAt(2.26), STANDING],
  },
  "mobility-infusion-stand-lowered": {
    create: stand,
    state: travelEndState("extension", "reverse"),
    promises: [
      topAt(1.43),
      {
        name: "the lowered hooks still stand over the outer tube",
        read: { type: "gap", from: ["hookArm-0"], to: ["outerTube"] },
        least: 0.05,
      },
    ],
  },
  "mobility-infusion-stand-rolling-aside": {
    create: stand,
    state: Object.fromEntries(
      [0, 1, 2, 3, 4].flatMap((leg) => [
        [`castorSwivel${leg}`, 90],
        [`castorRoll${leg}`, 40],
      ]),
    ),
    // A tyre of 24 sides rolls up to a third of a millimetre off its corner.
    promises: [
      {
        name: "the rolling castors stay on the floor",
        read: { type: "extent", along: "y", end: "min" },
        least: -1e-6,
        most: 0.0004,
      },
      {
        name: "a turned castor clears the leg over it",
        read: { type: "gap", from: ["castor-0"], to: ["leg-0"] },
        least: 0.005,
      },
    ],
  },
  "mobility-infusion-stand-of-an-own-size": {
    create: () => ownStand({}),
    promises: [
      STANDING,
      MASS_PROMISE,
      measures("y", "height"),
      stands("bagHook1", "height", 1, -0.027),
      ...castorsDown(4),
    ],
  },
  "mobility-infusion-stand-of-an-own-size-raised": {
    create: () => ownStand({}),
    state: travelEndState("extension"),
    promises: [topAt(1.5)],
  },
  "mobility-infusion-stand-with-sunk-hooks-refused": {
    create: () => ownStand({ build: { ...OWN_STAND, lowest: 0.78 } }),
    refused: true,
  },
  ...refusalCases(ownStand, {
    "mobility-infusion-stand-drawn-out-of-its-tube-refused": [
      { height: 1.6 },
      "The inner tube slides between its lowest and highest height.",
    ],
    "mobility-infusion-stand-with-a-thick-inner-tube-refused": [
      { diameter: 0.015 },
      "The inner tube runs in the outer one.",
    ],
    "mobility-infusion-stand-lighter-than-its-base-refused": [
      { mass: 3 },
      "The stand weighs more than its base alone.",
    ],
  }),
  "mobility-cane-of-an-own-size": {
    create: () => ownCane({}),
    promises: [
      STANDING,
      MASS_PROMISE,
      measures("y", "height"),
      {
        name: "the shaft is as thick as stated",
        read: { type: "extent", along: "x", parts: ["shaft"] },
        equals: { read: { type: "dimension", id: "diameter" } },
        within: 1e-9,
      },
      {
        name: "the hand closes round the stated handle",
        read: { type: "size", site: "grip", of: "aperture" },
        equals: { read: { type: "dimension", id: "handleDiameter" } },
        within: 1e-9,
      },
    ],
  },
  "mobility-walker-folded": {
    create: () => AutoMovieArchetypeWalker.create({ location: { file: "src/executable/cases/mobilityCases.ts", line: 420, column: 19 }, ...MOBILITY_INPUTS.walker }, 1),
    state: BOTH_FOLDED,
    promises: FOLDED,
  },
  "mobility-walker-of-an-own-size": {
    create: () => ownWalker({}),
    promises: [
      STANDING,
      MASS_PROMISE,
      measures("x", "width"),
      measures("y", "height"),
      measures("z", "depth"),
      {
        name: "a front wheel is as large as stated",
        read: { type: "extent", along: "y", parts: ["legFrontLeftWheel"] },
        equals: { read: { type: "dimension", id: "wheelDiameter" } },
        within: 1e-9,
      },
    ],
  },
  "mobility-walker-of-an-own-size-folded": {
    create: () => ownWalker({}),
    state: BOTH_FOLDED,
    promises: FOLDED,
  },
  "mobility-walker-wheels-turned": {
    create: () => ownWalker({}),
    state: { leftWheelSpin: 90, rightWheelSpin: 90 },
    promises: [STANDING, measures("z", "depth")],
  },
  ...refusalCases(ownWalker, {
    "mobility-walker-with-meeting-wheels-refused": [
      { width: 0.08 },
      "The wheels fit inside the front legs.",
    ],
    "mobility-walker-with-its-feet-on-its-wheels-refused": [
      { depth: 0.115 },
      "The rear feet stand clear of the front wheels.",
    ],
    "mobility-walker-folded-through-its-front-refused": [
      { build: { fold: { left: 90, right: 60 } } },
      "legBackLeft enters",
    ],
  }),
};
