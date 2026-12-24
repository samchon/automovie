import { AutoMovieArchetypeProductionGear } from "../../models/props/instrument/AutoMovieArchetypeProductionGear";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { liesOn } from "./internal/liesOn";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { travelEndState } from "./internal/travelEndState";

const { BUILD, REFERENCE } = AutoMovieArchetypeProductionGear;

type Kind = AutoMovieArchetypeProductionGear.Kind;
type Build = AutoMovieArchetypeProductionGear.IBuild;
type Changes = Partial<
  Record<AutoMovieArchetypeProductionGear.Dimension, number>
> & { build?: Partial<Build> };
type Sizes<K extends Kind> = Readonly<
  Record<keyof (typeof REFERENCE)[K], number>
>;

/** The sizes of every kind, each with that kind's own dimensions. */
type Sets = { readonly [K in Kind]: Sizes<K> };

const FIRST: Sets = REFERENCE;

/** A smaller slate, a shorter pole and a taller rig, an author's own sizes. */
const OWN: Sets = {
  clapperboard: {
    width: 0.2,
    height: 0.15,
    thickness: 0.006,
    stickHeight: 0.025,
    clapTravel: 45,
    mass: 0.2,
  },
  boomPole: {
    diameter: 0.03,
    outerLength: 0.9,
    innerDiameter: 0.022,
    innerLength: 0.8,
    extension: 0.6,
    micDiameter: 0.04,
    micLength: 0.15,
    mass: 0.8,
  },
  tripodCameraRig: {
    headHeight: 1.4,
    spread: 1,
    legDiameter: 0.035,
    columnDiameter: 0.08,
    cameraWidth: 0.18,
    cameraHeight: 0.2,
    cameraDepth: 0.36,
    lensDiameter: 0.12,
    lensLength: 0.2,
    handleLength: 0.4,
    panTravel: 90,
    tiltDown: 30,
    tiltUp: 40,
    focusTravel: 90,
    mass: 9,
  },
};

const OWN_CHANGES: Readonly<Record<Kind, Changes>> = OWN;

/** A second build: more stripes, longer sleeves, wider-set legs, another ring. */
const OWN_BUILD: Build = {
  ...BUILD,
  sticks: {
    stripes: 5,
    stripe: 0.08,
    lean: 0.02,
    bare: 0.1,
    proud: 1.1,
    bolt: 0.3,
    boltLength: 1.5,
    grip: { at: 0.3, length: 0.3 },
  },
  sleeve: { length: 0.2, diameter: 1.3, upper: 0.3 },
  collar: 1.2,
  capsule: [
    { at: 0, width: 1 },
    { at: 0.9, width: 1 },
    { at: 1, width: 0.6 },
  ],
  leg: { pivot: 0.6, upper: 0.55, lower: 0.4, rod: 0.6 },
  lens: {
    barrel: 0.8,
    glass: 0.7,
    glassThickness: 0.03,
    hood: 0.3,
    ring: 0.2,
    ringLength: 0.3,
    ringWidth: 0.92,
    clear: 0.02,
    tab: { width: 0.12, length: 0.5, edge: 0.03 },
  },
};

const gear = (kind: Kind, changes: Changes = {}) =>
  AutoMovieArchetypeProductionGear.create({
    kind,
    ...REFERENCE[kind],
    ...changes,
  });

const fault = (
  kind: Kind,
  changes: Changes,
  reason: string,
): IArchetypeCase => ({
  create: () => gear(kind, changes),
  faults: reason,
});

/** One case at the kind's reference and the same at the author's own sizes. */
const both = <K extends Kind>(
  kind: K,
  name: string,
  promises: (size: Sizes<K>, build: Build) => readonly IArchetypePromise[],
  state?: IArchetypeCase["state"],
): Readonly<Record<string, IArchetypeCase>> => ({
  [`productionGear-${name}`]: {
    create: () => gear(kind),
    ...(state && { state }),
    promises: promises(FIRST[kind], BUILD),
  },
  [`productionGear-${name}-of-other-sizes`]: {
    create: () => gear(kind, { ...OWN_CHANGES[kind], build: OWN_BUILD }),
    ...(state && { state }),
    promises: promises(OWN[kind], OWN_BUILD),
  },
});

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** The clap stick's grip stands this many degrees open about the hinge. */
const clapped = (
  size: Sizes<"clapperboard">,
  { sticks }: Build,
  degrees: number,
): readonly IArchetypePromise[] => {
  const angle = radians(degrees);
  const reach = (0.5 + sticks.grip.at) * size.width;
  return placedAt("stickGrip", {
    x:
      -size.width / 2 +
      reach * Math.cos(angle) -
      size.stickHeight * Math.sin(angle),
    y:
      size.height +
      size.stickHeight +
      reach * Math.sin(angle) +
      size.stickHeight * Math.cos(angle),
  });
};

/** Where the microphone ends, the tube pushed in. */
const poleEnd = (size: Sizes<"boomPole">) =>
  size.outerLength / 2 + size.micDiameter + size.micLength;

/** The tipped plate, camera and handle keep clear of base and legs. */
const TIPPED_CLEAR: IArchetypePromise = {
  name: "what the drum carries clears the pan base and the legs",
  read: {
    type: "gap",
    from: ["tiltPlate", "camera", "lensHood", "handleSleeve"],
    to: ["headBase", "leg-0", "leg-1", "leg-2"],
  },
  least: 0.003,
};

/** The focus tab stands to one side of the lens by its arc. */
const focused = (end: "travel" | "reverse") =>
  both(
    "tripodCameraRig",
    `rig-focused-${end === "travel" ? "near" : "far"}`,
    (size, { lens }) => [
      partReaches(
        "focusTab",
        "x",
        "center",
        (end === "travel" ? -1 : 1) *
          ((lens.ringWidth + lens.tab.width) / 2 - lens.tab.edge) *
          size.lensDiameter *
          Math.sin(radians(size.focusTravel)),
        1e-6,
      ),
      facingPromise("focusGrip", "y", 180 - size.focusTravel),
    ],
    travelEndState("focusRing", end),
  );

const RODS = ["legRod-0", "legRod-1", "legRod-2"] as const;

/** What a crew needs of the slate, pole and camera rig. */
export const productionGearCases: Readonly<Record<string, IArchetypeCase>> = {
  ...both("clapperboard", "clapperboard", (size, build) => [
    RESTING_PROMISE,
    MASS_PROMISE,
    facingPromise("slateGrip", "x", 180),
    facingPromise("stickGrip", "y", 0),
    partReaches("slate", "x", "max", size.width / 2),
    partReaches("clapStick", "y", "max", size.height + 2 * size.stickHeight),
    partReaches("hingeBolt", "x", "center", -size.width / 2),
    partReaches("hingeBolt", "y", "center", size.height + size.stickHeight),
    ...clapped(size, build, 0),
    liesOn("clapStick", "lowerStick"),
  ]),
  ...both(
    "clapperboard",
    "clapperboard-open",
    (size, build) => clapped(size, build, size.clapTravel),
    travelEndState("hinge"),
  ),
  ...both("boomPole", "boom-pole", (size) => [
    RESTING_PROMISE,
    MASS_PROMISE,
    facingPromise("micCapsule", "x", 0),
    facingPromise("lowerGrip", "y", 0),
    partReaches("outerTube", "x", "min", -size.outerLength / 2),
    partReaches("capsule", "x", "max", poleEnd(size)),
    {
      name: "a hand's width and more lies between the two grips",
      read: { type: "gap", from: ["lowerSleeve"], to: ["upperSleeve"] },
      least: 0.3,
    },
  ]),
  ...both(
    "boomPole",
    "boom-pole-extended",
    (size) => [
      partReaches("capsule", "x", "max", poleEnd(size) + size.extension),
      {
        name: "the drawn tube still runs inside the outer one",
        read: {
          type: "distance",
          from: { parts: ["innerTube"], align: { x: "min" } },
          to: { parts: ["outerTube"], align: { x: "max" } },
          along: "x",
        },
        equals: size.innerLength - size.micDiameter - size.extension,
        within: 1e-9,
      },
    ],
    travelEndState("extension"),
  ),
  ...both("tripodCameraRig", "rig", (size, { head, lens }) => {
    const plateTop = size.headHeight + head.plate * size.columnDiameter;
    return [
      RESTING_PROMISE,
      MASS_PROMISE,
      facingPromise("viewfinder", "z", 180),
      facingPromise("focusRing", "z", 0),
      facingPromise("focusGrip", "y", 180),
      ...placedAt("focusGrip", {
        x: 0,
        y: plateTop + size.cameraHeight / 2,
        z:
          size.cameraDepth / 2 +
          (lens.ring + lens.ringLength / 2) * size.lensLength,
      }),
      partReaches("camera", "y", "min", plateTop),
      partReaches(
        "lensHood",
        "z",
        "max",
        size.cameraDepth / 2 + size.lensLength,
      ),
      TIPPED_CLEAR,
      {
        name: "the ring turns clear of the lens in it",
        read: { type: "gap", from: ["ring"], to: ["lens"] },
        least: 0.0005,
      },
    ];
  }),
  ...both(
    "tripodCameraRig",
    "rig-folded",
    (size, { leg }) => [
      {
        name: "the folded legs hang straight under the hub",
        read: {
          type: "extent",
          parts: ["leg-0", "leg-1", "leg-2", ...RODS],
          along: "x",
        },
        most: 2 * leg.pivot * size.columnDiameter + size.legDiameter,
      },
    ],
    travelEndState({
      legFold0: "travel",
      legFold1: "travel",
      legFold2: "travel",
    }),
  ),
  ...both(
    "tripodCameraRig",
    "rig-legs-pushed-in",
    (size, { leg }) => [
      {
        name: "each foot rises by the way its section goes up",
        read: { type: "extent", parts: RODS, along: "y", end: "min" },
        equals:
          leg.lower *
          (size.headHeight - ((1 + leg.rod) / 2) * size.legDiameter),
        within: 1e-9,
      },
    ],
    travelEndState({
      legSection0: "travel",
      legSection1: "travel",
      legSection2: "travel",
    }),
  ),
  ...both(
    "tripodCameraRig",
    "rig-panned",
    (size) => [facingPromise("viewfinder", "z", 180 - size.panTravel)],
    travelEndState("pan"),
  ),
  "productionGear-rig-panned-right-round": {
    create: () => gear("tripodCameraRig"),
    state: travelEndState("pan"),
    promises: [
      partReaches(
        "lensHood",
        "z",
        "min",
        -REFERENCE.tripodCameraRig.cameraDepth / 2 -
          REFERENCE.tripodCameraRig.lensLength,
        1e-6,
      ),
    ],
  },
  ...both(
    "tripodCameraRig",
    "rig-panned-back",
    (size) => [facingPromise("viewfinder", "z", 180 - size.panTravel)],
    travelEndState("pan", "reverse"),
  ),
  ...both(
    "tripodCameraRig",
    "rig-tilted-down",
    (size) => [
      facingPromise("viewfinder", "y", 90 - size.tiltDown),
      TIPPED_CLEAR,
    ],
    travelEndState("tilt"),
  ),
  ...both(
    "tripodCameraRig",
    "rig-tilted",
    (size) => [
      facingPromise("viewfinder", "y", 90 + size.tiltUp),
      TIPPED_CLEAR,
    ],
    travelEndState("tilt", "reverse"),
  ),
  ...focused("travel"),
  ...focused("reverse"),
  "productionGear-stubby-stick": fault(
    "clapperboard",
    { stickHeight: 0.3 },
    "The clap stick is longer than it is high.",
  ),
  "productionGear-thick-inner": fault(
    "boomPole",
    { innerDiameter: 0.036 },
    "The inner tube runs inside the outer one.",
  ),
  "productionGear-short-inner": fault(
    "boomPole",
    { extension: 1.3 },
    "The drawn-out inner tube stays in the outer one.",
  ),
  "productionGear-long-inner": fault(
    "boomPole",
    { innerLength: 1.25 },
    "The inner tube is no longer than the outer one.",
  ),
  "productionGear-sleeves-in-one": fault(
    "boomPole",
    { build: { sleeve: { length: 0.6, diameter: 1.4, upper: 0.25 } } },
    "upperSleeve enters",
  ),
  "productionGear-tall-lens": fault(
    "tripodCameraRig",
    { cameraHeight: 0.1 },
    "The lens is no taller than the camera.",
  ),
  "productionGear-wide-lens": fault(
    "tripodCameraRig",
    { cameraWidth: 0.1 },
    "The lens is no wider than the camera.",
  ),
  "productionGear-feet-within-the-hub": fault(
    "tripodCameraRig",
    { spread: 0.05 },
    "The feet stand further out than the legs' pivots.",
  ),
  "productionGear-tipped-too-far-forward": fault(
    "tripodCameraRig",
    { tiltDown: 80 },
    "tiltPlate enters",
  ),
  "productionGear-tipped-too-far-back": fault(
    "tripodCameraRig",
    { tiltUp: 80 },
    "tiltPlate enters",
  ),
  "productionGear-lens-on-slate": fault(
    "clapperboard",
    { lensLength: 0.1 },
    OTHER_KIND_REASON,
  ),
};
