import { MOBILITY_INPUTS } from "./internal/MOBILITY_INPUTS";
import { AutoMovieArchetypeAxillaryCrutch } from "../../templates/props/AutoMovieArchetypeAxillaryCrutch";
import * as LegacyCane from "../../internal/models/props/equipment/AutoMovieArchetypeCane";
import { AutoMovieArchetypeCane } from "../../templates/props/AutoMovieArchetypeCane";
import { AutoMovieArchetypeCrutch } from "../../templates/props/AutoMovieArchetypeCrutch";
import * as LegacyInfusionStand from "../../internal/models/props/equipment/AutoMovieArchetypeInfusionStand";
import { AutoMovieArchetypeInfusionStand } from "../../templates/props/AutoMovieArchetypeInfusionStand";
import { AutoMovieArchetypeLongCane } from "../../templates/props/AutoMovieArchetypeLongCane";
import * as LegacyWalker from "../../internal/models/props/equipment/AutoMovieArchetypeWalker";
import { AutoMovieArchetypeWalker } from "../../templates/props/AutoMovieArchetypeWalker";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { pairedPartCases } from "./internal/pairedPartCases";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { faultyCases } from "./internal/faultyCases";
import { travelEndState } from "./internal/travelEndState";
import { asPartCase } from "./internal/asPartCase";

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
function ownCrutch(change: Partial<AutoMovieArchetypeCrutch.IPartParams>) {
  return AutoMovieArchetypeCrutch.part({
    ...MOBILITY_INPUTS.Crutch,
    height: 0.78,
    rise: 0.17,
    handleLength: 0.09,
    handleDiameter: 0.03,
    cuffDiameter: 0.07,
    kg: 0.4,
    ...change,
  });
}

/** A cane whose red foot is longer than usual. */
function ownLongCane(change: Partial<AutoMovieArchetypeLongCane.IPartParams>) {
  return AutoMovieArchetypeLongCane.part({
    ...MOBILITY_INPUTS.LongCane,
    kg: MOBILITY_INPUTS.LongCane.mass,
    foot: 0.4,
    ...change,
  });
}

/** A child's underarm crutch. */
function childCrutch(change: Partial<AutoMovieArchetypeAxillaryCrutch.IPartParams>) {
  return AutoMovieArchetypeAxillaryCrutch.part({
    ...MOBILITY_INPUTS.AxillaryCrutch,
    length: 0.9,
    diameter: 0.018,
    gripLength: 0.09,
    gripHeight: 0.55,
    splitHeight: 0.28,
    railHeight: 0.385,
    padWidth: 0.15,
    kg: 0.6,
    ...change,
  });
}

/** A cane for a short walker, of an author's own shaft. */
function ownCane(change: Partial<LegacyCane.AutoMovieArchetypeCane.ISpecimenParams>) {
  return LegacyCane.AutoMovieArchetypeCane.create({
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
function ownWalker(change: Partial<LegacyWalker.AutoMovieArchetypeWalker.ISpecimenParams>) {
  return LegacyWalker.AutoMovieArchetypeWalker.create({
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
  change: Partial<LegacyInfusionStand.AutoMovieArchetypeInfusionStand.ISpecimenParams>,
) {
  return LegacyInfusionStand.AutoMovieArchetypeInfusionStand.create({
    sizes: "specimen",
    height: 1.2,
    diameter: 0.03,
    width: 0.5,
    mass: 6,
    build: OWN_STAND,
    ...change,
  });
}

const OWN_STAND: Partial<LegacyInfusionStand.AutoMovieArchetypeInfusionStand.IStand> = {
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

/** When the author omits the grip diameter the shaft determines it, even on a smaller frame. */
const UNDERARM_FIT: readonly IArchetypePromise[] = [
  {
    name: "the grip opening follows the shaft diameter",
    read: { type: "size", site: "grip", of: "aperture" },
    equals: { read: { type: "dimension", id: "diameter" } },
  },
  {
    name: "the handgrip spans the opening between the rails",
    read: { type: "extent", along: "z", parts: ["handgrip"] },
    equals: { read: { type: "dimension", id: "gripLength" } },
  },
  {
    name: "the pad reaches across the rails",
    read: { type: "extent", along: "z", parts: ["pad"] },
    equals: { read: { type: "dimension", id: "padWidth" } },
  },
  {
    name: "the pad has its stated thickness across the shaft",
    read: { type: "extent", along: "x", parts: ["pad"] },
    equals: { read: { type: "dimension", id: "padDepth" } },
  },
];

/** The white tube must meet both the lower tube and the grip. */
const CANE_JOINS: readonly IArchetypePromise[] = [
  {
    name: "the coloured tube ends at the foot boundary",
    read: { type: "extent", along: "y", parts: ["shaft"], end: "max" },
    equals: { read: { type: "dimension", id: "foot" } },
  },
  {
    name: "the white tube starts at the foot boundary",
    read: { type: "extent", along: "y", parts: ["white"], end: "min" },
    equals: { read: { type: "dimension", id: "foot" } },
  },
  {
    name: "the white tube ends at the base of the grip",
    read: { type: "extent", along: "y", parts: ["white"], end: "max" },
    equals: { read: { type: "extent", along: "y", parts: ["handle"], end: "min" } },
  },
  {
    name: "the grip spans the stated length",
    read: { type: "size", site: "grip", of: "length" },
    equals: { read: { type: "dimension", id: "gripLength" } },
  },
];

/** The published stand, set to 1.8 m. */
const stand = () =>
  AutoMovieArchetypeInfusionStand.part({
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
    create: () => asPartCase("case", AutoMovieArchetypeCrutch.part({ ...MOBILITY_INPUTS.Crutch }), { seed: 1 }),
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
  ...faultyCases(ownCrutch, {
    "mobility-forearm-crutch-without-a-cuff-faulty": [
      { cuffDiameter: 0 },
      "Value outside Measured support component.",
    ],
  }),
  "mobility-long-cane-with-a-long-foot": {
    create: () => ownLongCane({}),
    promises: [
      STANDING,
      measures("y", "length"),
      ...CANE_JOINS,
      {
        name: "the red foot ends where it is stated",
        read: { type: "distance", from: { at: {} }, to: { parts: ["shaft"], align: { y: "max" } }, along: "y" },
        equals: { read: { type: "dimension", id: "foot" } },
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(ownLongCane, {
    "mobility-long-cane-held-on-its-foot-faulty": [
      { foot: 1.1 },
      "handle enters",
    ],
  }),
  "mobility-axillary-crutch-for-a-child": {
    create: () => childCrutch({}),
    promises: [
      STANDING,
      measures("y", "length"),
      ...UNDERARM_FIT,
      stands("pad", "length"),
      stands("grip", "gripHeight"),
      {
        name: "both rails land under the pad",
        read: { type: "extent", along: "z", parts: ["frontRail", "backRail"] },
        most: { read: { type: "dimension", id: "padWidth" } },
      },
    ],
  },
  ...faultyCases(childCrutch, {
    "mobility-axillary-crutch-with-rails-past-its-pad-faulty": [
      { padWidth: 0.1 },
      "Rail reaches",
    ],
    "mobility-axillary-crutch-with-its-handgrip-in-the-fork-faulty": [
      { gripHeight: 0.37 },
      "handgrip enters",
    ],
    "mobility-axillary-crutch-with-its-handgrip-in-the-pad-faulty": [
      { gripHeight: 0.87 },
      "handgrip enters",
    ],
  }),
  "mobility-axillary-crutch": {
    create: () => asPartCase("case", AutoMovieArchetypeAxillaryCrutch.part({ ...MOBILITY_INPUTS.AxillaryCrutch, kg: MOBILITY_INPUTS.AxillaryCrutch.mass }), { seed: 1 }),
    promises: [
      STANDING,
      measures("y", "length"),
      ...UNDERARM_FIT,
      stands("pad", "length"),
      stands("grip", "gripHeight"),
    ],
  },
  "mobility-long-cane": {
    create: () => asPartCase("case", AutoMovieArchetypeLongCane.part({ ...MOBILITY_INPUTS.LongCane, kg: MOBILITY_INPUTS.LongCane.mass }), { seed: 1 }),
    promises: [
      STANDING,
      measures("y", "length"),
      ...CANE_JOINS,
      stands("grip", "length", 1, -MOBILITY_INPUTS.LongCane.gripLength / 2),
    ],
  },
  "mobility-cane": {
    create: () => asPartCase("case", AutoMovieArchetypeCane.part({ ...MOBILITY_INPUTS.cane, kg: MOBILITY_INPUTS.cane.mass }), { seed: 1 }),
    promises: [STANDING, measures("y", "height")],
  },
  "mobility-walker": {
    create: () => asPartCase("case", AutoMovieArchetypeWalker.part({ ...MOBILITY_INPUTS.walker }), { seed: 1 }),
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
    create: () => asPartCase("case", AutoMovieArchetypeWalker.part({ ...MOBILITY_INPUTS.walker, model: "junior" }), { seed: 1 }),
    promises: [STANDING, measures("x", "width"), measures("y", "height")],
  },
  ...pairedPartCases("mobility-infusion-stand-part", () => AutoMovieArchetypeInfusionStand.part({
    height: 1.8, width: 0.68, diameter: 0.04, build: { legs: 4, hooks: 2 }, kg: 13,
  }), {
    promises: [
      STANDING,
      { name: "the four-legged stand weighs 13 kg", read: { type: "mass" }, equals: 13 },
      ...placedAt("hook", { x: 0, y: 1.8, z: 0 }),
      ...placedAt("bagHook0", { x: 0, y: 1.773, z: 0.067 }),
      ...placedAt("bagHook1", { x: 0, y: 1.773, z: -0.067 }),
    ],
  }),
  "mobility-infusion-stand": {
    create: () => asPartCase("case", AutoMovieArchetypeInfusionStand.part({}), { seed: 1 }),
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
  "mobility-infusion-stand-with-sunk-hooks-faulty": {
    create: () => ownStand({ build: { ...OWN_STAND, lowest: 0.78 } }),
    faults: true,
  },
  ...faultyCases(ownStand, {
    "mobility-infusion-stand-drawn-out-of-its-tube-faulty": [
      { height: 1.6 },
      "The inner tube slides between its lowest and highest height.",
    ],
    "mobility-infusion-stand-with-a-thick-inner-tube-faulty": [
      { diameter: 0.015 },
      "The inner tube runs in the outer one.",
    ],
    "mobility-infusion-stand-lighter-than-its-base-faulty": [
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
    create: () => asPartCase("case", AutoMovieArchetypeWalker.part({ ...MOBILITY_INPUTS.walker }), { seed: 1 }),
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
  ...faultyCases(ownWalker, {
    "mobility-walker-with-meeting-wheels-faulty": [
      { width: 0.08 },
      "The wheels fit inside the front legs.",
    ],
    "mobility-walker-with-its-feet-on-its-wheels-faulty": [
      { depth: 0.115 },
      "The rear feet stand clear of the front wheels.",
    ],
    "mobility-walker-folded-through-its-front-faulty": [
      { build: { fold: { left: 90, right: 60 } } },
      "legBackLeft enters",
    ],
  }),
};
