import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";
import { AutoMovieArchetypeFootballFlag } from "../../models/sport/equipment/AutoMovieArchetypeFootballFlag";
import { AutoMovieArchetypeLacrosseCrosse } from "../../models/sport/equipment/AutoMovieArchetypeLacrosseCrosse";
import { AutoMovieArchetypeLariat } from "../../models/sport/equipment/AutoMovieArchetypeLariat";
import { AutoMovieArchetypePoloMallet } from "../../models/sport/equipment/AutoMovieArchetypePoloMallet";
import { AutoMovieArchetypeRelayBaton } from "../../models/sport/equipment/AutoMovieArchetypeRelayBaton";
import { AutoMovieArchetypeArrow } from "../../models/archery/AutoMovieArchetypeArrow";
import { COSTUME_INPUTS } from "./internal/COSTUME_INPUTS";
import { PROJECTILE_INPUTS } from "./internal/PROJECTILE_INPUTS";
import { AutoMovieArchetypeBow } from "../../models/weapons/AutoMovieArchetypeBow";
import { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import { BLADE_PROP_INPUTS } from "./internal/BLADE_PROP_INPUTS";
import { AutoMovieArchetypeMagazine } from "../../models/weapons/AutoMovieArchetypeMagazine";
import { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";
import { AutoMovieArchetypeShield } from "../../models/weapons/AutoMovieArchetypeShield";
import { AutoMovieArchetypeStageBladeCarrier } from "../../models/weapons/AutoMovieArchetypeStageBladeCarrier";
import { AutoMovieArchetypeStageHandBowProp } from "../../models/weapons/AutoMovieArchetypeStageHandBowProp";
import { AutoMovieArchetypeStageHolster } from "../../models/weapons/AutoMovieArchetypeStageHolster";
import { AutoMovieArchetypeStageQuiver } from "../../models/weapons/AutoMovieArchetypeStageQuiver";
import { AutoMovieArchetypeStageShaftToken } from "../../models/weapons/AutoMovieArchetypeStageShaftToken";
import { AutoMovieArchetypeStageStockBowProp } from "../../models/weapons/AutoMovieArchetypeStageStockBowProp";
import { AutoMovieArchetypeWeaponLoop } from "../../models/weapons/AutoMovieArchetypeWeaponLoop";
import { AutoMovieArchetypeWeaponRack } from "../../models/weapons/AutoMovieArchetypeWeaponRack";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { faultyCases } from "./internal/faultyCases";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

/** A full rifle magazine by its author's own measures. */
const RIFLE_MAGAZINE = {
  model: "specimen",
  loaded: true,
  length: 0.16,
  width: 0.026,
  depth: 0.075,
  mass: 0.2,
  curve: 0.012,
  roundDiameter: 0.011,
  roundLength: 0.055,
  rounds: 0.3,
} as const satisfies Partial<AutoMovieArchetypeMagazine.IParams>;

/** That magazine with changes laid over its measures. */
function magazineOf(
  change: Partial<AutoMovieArchetypeMagazine.IParams>,
): ReturnType<typeof AutoMovieArchetypeMagazine.create> {
  return AutoMovieArchetypeMagazine.create({
    location: { file: "src/executable/cases/carriedCases.ts", line: 70, column: 10 },
    kind: "rifle",
    ...RIFLE_MAGAZINE,
    ...change,
  }, 1);
}

/** An arrow of its author's own sizes, with a head and feathers. */
const fletchedShaft = (
  changes: Partial<Extract<AutoMovieArchetypeStageShaftToken.IParams, { kind: "arrow" }>>,
) =>
  AutoMovieArchetypeStageShaftToken.create({
    location: { file: "src/executable/cases/carriedCases.ts", line: 63, column: 3 },
    ...PROJECTILE_INPUTS.arrowSpecimen,
    ...changes,
    kind: "arrow",
  });

/** The rim of the crosse's head, scoop to throat. */
const RIMS: string[] = ["rim"];

/** A thin flag that hangs in four lengths. */
const thinFlag = (
  changes: Partial<AutoMovieArchetypeFootballFlag.IParams> = {},
) =>
  AutoMovieArchetypeFootballFlag.create({
    location: { file: "src/executable/cases/carriedCases.ts", line: 34, column: 3 },
    mass: 0.012,
    length: 0.388,
    width: 0.047,
    thickness: 0.0008,
    lengths: 4,
    fold: 120,
    ...changes,
  });

/** Where the changed implements below are stated. */
const HERE = {
  file: "src/executable/cases/carriedCases.ts",
  line: 1,
  column: 1,
} as const;

const lariat = (changes: Partial<AutoMovieArchetypeLariat.IParams>) =>
  AutoMovieArchetypeLariat.create({ location: HERE, ...SPORT_INPUTS.lariat, ...changes }, 2);

const poloMallet = (changes: Partial<AutoMovieArchetypePoloMallet.IParams>) =>
  AutoMovieArchetypePoloMallet.create(
    { location: HERE, ...SPORT_INPUTS.poloMallet, ...changes },
    3,
  );

const relayBaton = (changes: Partial<AutoMovieArchetypeRelayBaton.IParams>) =>
  AutoMovieArchetypeRelayBaton.create(
    { location: HERE, ...SPORT_INPUTS.relayBaton, ...changes },
    4,
  );

/** Authored values: no mesh was measured. */
const MESH = {
  fabric: { bending: 2e-5, warp: 4000, weft: 3000 },
  source: "Authored for this test.",
} as const;

/** A men's crosse with a deeper pocket than its reference. */
const deepCrosse = (
  changes: Partial<AutoMovieArchetypeLacrosseCrosse.IParams> = {},
) =>
  AutoMovieArchetypeLacrosseCrosse.create({
    location: { file: "src/executable/cases/carriedCases.ts", line: 60, column: 3 },
    mass: 0.35,
    length: 1,
    head: 0.26,
    width: 0.16,
    depth: 0.026,
    pocketDepth: 0.05,
    ...changes,
  });

/** The implements a player carries, wears or swings: a flag, crosse, lariat, mallet and baton. */
/** A small steel buckler of its author's own sizes. */
const fistBuckler = (
  changes: Partial<AutoMovieArchetypeShield.IKindParams<"buckler">> = {},
) =>
  AutoMovieArchetypeShield.create({
    location: { file: "src/executable/cases/carriedCases.ts", line: 124, column: 3 },
    kind: "buckler",
    model: "specimen",
    edge: "bound",
    diameter: 0.3,
    mass: 1.1,
    boardThickness: 0.0015,
    binding: 0.003,
    bossRadius: 0.06,
    bossHeight: 0.045,
    bossWall: 0.0015,
    holeRadius: 0.05,
    gripDiameter: 0.024,
    gripLength: 0.13,
    ...changes,
  });

/** A strapped shield for a longer forearm. */
const longArmed = (
  changes: Partial<AutoMovieArchetypeShield.IKindParams<"strapped">> = {},
) =>
  AutoMovieArchetypeShield.create({
    location: { file: "src/executable/cases/carriedCases.ts", line: 146, column: 3 },
    ...BLADE_PROP_INPUTS.shield.strapped,
    gripOffset: 0.2,
    gripRoom: 0.04,
    strapOffset: 0.15,
    strapSpan: 0.13,
    armRoom: 0.11,
    strapWidth: 0.06,
    strapThickness: 0.005,
    ...changes,
  });

export const carriedCases: Readonly<Record<string, IArchetypeCase>> = {
  "carried-football-flag": {
    create: () => AutoMovieArchetypeFootballFlag.create({ location: { file: "src/executable/cases/carriedCases.ts", line: 28, column: 19 },  ...SPORT_INPUTS.footballFlag,  }, 1),
    promises: [
      {
        name: "the strip hangs down from its socket at the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "max" } },
          along: "y",
        },
        equals: 0,
        within: 1e-12,
      },
    ],
  },
  "carried-football-flag-thin": {
    create: () => thinFlag(),
    promises: [
      MASS_PROMISE,
      ...placedAt("socket", { x: 0, y: 0, z: 0 }),
      ...placedAt("grip", { x: 0, y: -0.194, z: 0 }),
      ...placedAt("tip", { x: 0, y: -0.388, z: 0 }),
      partReaches("strip4", "y", "max", -0.291),
      partReaches("strip1", "x", "max", 0.0235),
      partReaches("strip1", "z", "max", 0.0004),
    ],
  },
  "carried-football-flag-swung-back": {
    create: () => thinFlag(),
    state: travelEndState("fold1"),
    promises: [
      travelPromise("fold1"),
      // The lower three lengths swing 120 degrees about the first hinge.
      ...placedAt("tip", {
        x: 0,
        y: -0.097 + 0.291 / 2,
        z: -0.291 * Math.sin((120 * Math.PI) / 180),
      }),
    ],
  },
  "carried-football-flag-longer-than-the-rules": {
    create: () => thinFlag({ length: 0.42 }),
    promises: [
      MASS_PROMISE,
      partReaches("strip4", "y", "max", -0.315),
      ...placedAt("tip", { x: 0, y: -0.42, z: 0 }),
    ],
  },
  ...faultyCases(thinFlag, {
    "carried-football-flag-folds-through-itself": [
      { fold: 200 },
      "Value outside A strip folds back on itself at most.",
    ],
  }),
  "carried-lacrosse-crosse": {
    create: () => AutoMovieArchetypeLacrosseCrosse.create({ location: { file: "src/executable/cases/carriedCases.ts", line: 44, column: 19 },  ...SPORT_INPUTS.lacrosse,  }, 3),
    promises: [
      {
        name: "the scoop is on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: RIMS, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the shaft's foot stands on the head's throat, the head's length up",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["shaft"], align: { y: "min" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "head" } },
        within: 1e-9,
      },
    ],
  },
  "carried-lacrosse-crosse-deep-pocket": {
    create: () => deepCrosse(),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      partReaches("shaft", "y", "max", 1),
      partReaches("mesh-3", "z", "min", -0.05, 2e-3),
      // A ball at the head's middle lies its radius under it, and as far before the
      // pocket's floor as strings of this slope hold it.
      ...placedAt("pocket", { x: 0, y: 0.09815, z: -0.011535 }, 1e-5),
    ],
  },
  "carried-lacrosse-crosse-limp-mesh": {
    create: () => deepCrosse({ mesh: MESH }),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      partReaches("pocket-mesh", "z", "min", -0.05),
      partReaches("pocket-mesh", "z", "max", 0),
      ...placedAt("lace0", { x: 0, y: 0.26, z: 0 }),
      ...placedAt("lace3", { x: 0.087, y: 0.1335, z: 0 }),
    ],
  },
  "carried-lacrosse-crosse-narrower-than-the-rules": {
    create: () => deepCrosse({ width: 0.14 }),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      {
        name: "the head is as wide inside as stated",
        read: { type: "size", site: "blade", of: "width" },
        equals: 0.14,
        within: 1e-9,
      },
    ],
  },
  "carried-lacrosse-crosse-deeper-than-the-rules": {
    create: () => deepCrosse({ pocketDepth: 0.12 }),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      partReaches("mesh-3", "z", "min", -0.12, 2e-3),
    ],
  },
  "carried-lariat": {
    create: () => AutoMovieArchetypeLariat.create({ location: { file: "src/executable/cases/carriedCases.ts", line: 71, column: 19 },  ...SPORT_INPUTS.lariat, loop: 1.6, spoke: 1.2, turns: 3 }, 2),
    promises: [
      {
        name: "the hondo stands round the loop's far side",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["hondo"], align: { z: "center" } },
          along: "z",
        },
        equals: 0.8,
        within: 1e-9,
      },
      {
        name: "the loop runs through the hondo without cutting it",
        read: { type: "gap", from: ["loop"], to: ["hondo"] },
        least: 0,
        most: 1e-3,
      },
      RESTING_PROMISE,
      {
        name: "the spoke runs its length from the hondo to the swinging hand",
        read: {
          type: "distance",
          from: { parts: ["hondo"], align: { z: "max" } },
          to: { parts: ["spoke"], align: { z: "max" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "spoke" } },
        within: 1e-3,
      },
    ],
  },
  "carried-lariat-own": {
    create: () =>
      lariat({
        length: 12,
        diameter: 0.011,
        hondoLength: 0.05,
        coilRadius: 0.2,
        slack: 0.5,
        holdLength: 0.12,
        mass: 0.9,
      }),
    // The 1.2 m loop, the 0.05 m eye round its rim and the 0.9 m spoke.
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      ...placedAt("loop", { x: 0, y: 0.011, z: 0 }),
      ...placedAt("spoke", { x: 0, z: 1.525 }, 1e-6),
      partReaches("coil", "z", "center", 2.225, 1e-6),
      {
        name: "each hand takes the author's length of rope",
        read: { type: "size", site: "spoke", of: "length" },
        equals: 0.12,
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(lariat, {
    "carried-lariat-eye-too-small": [
      { hondoLength: 0.02 },
      "The rope runs through the hondo.",
    ],
    "carried-lariat-hand-on-eye": [
      { spoke: 0.04 },
      "The hand holds the spoke past the hondo.",
    ],
  }),
  "carried-polo-mallet-leaning": {
    create: () =>
      poloMallet({
        length: 1.35,
        headLength: 0.24,
        headDiameter: 0.05,
        headLean: 10,
        gripLength: 0.25,
        gripDiameter: 0.03,
        slingDiameter: 0.006,
      }),
    // The leaning head lifts the mallet by the sine of 10 degrees over 95 mm.
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      partReaches("grip", "y", "max", 1.366497, 1e-5),
      partReaches("grip", "y", "min", 1.116497, 1e-5),
      ...placedAt("head", { x: 0, y: 0.041497, z: 0 }, 1e-5),
      // The 6 mm cord hangs behind the 30 mm grip.
      ...placedAt("sling", { x: 0, z: -0.018 }),
    ],
  },
  "carried-polo-mallet-whippy": {
    create: () =>
      poloMallet({ whip: { length: 0.8, shortest: 0.97, longest: 0.25, halvings: 3 } }),
    // Four links of 0.2 m, up from the middle of the 45 mm head.
    promises: [
      RESTING_PROMISE,
      ...placedAt("whip1", { x: 0, y: 0.2225, z: 0 }),
      ...placedAt("whip3", { x: 0, y: 0.6225, z: 0 }),
      ...placedAt("headSeat", { x: 0, y: 0.0225, z: 0 }),
    ],
  },
  ...faultyCases(poloMallet, {
    "carried-polo-mallet-thick-head": [
      { headDiameter: 0.3 },
      "The head is a cigar, longer than it is thick.",
    ],
    "carried-polo-mallet-cane-through-grip": [
      { caneDiameter: 0.03 },
      "The grip is wrapped round the cane.",
    ],
    "carried-polo-mallet-grip-on-the-head": [
      { length: 0.3, gripLength: 0.27 },
      "grip enters",
    ],
    "carried-polo-mallet-head-along-cane": [
      { headLean: 60 },
      "Value outside The head lies across the cane, not along it.",
    ],
  }),
  "carried-polo-mallet": {
    create: () => AutoMovieArchetypePoloMallet.create({ location: { file: "src/executable/cases/carriedCases.ts", line: 98, column: 19 },  ...SPORT_INPUTS.poloMallet, length: 1.3 }, 3),
    promises: [
      {
        name: "the head lies on the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["head"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the grip tops the mallet at its length",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["grip"], align: { y: "max" } },
          along: "y",
        },
        equals: 1.3,
        within: 1e-9,
      },
    ],
  },
  "carried-bow-longbow": {
    create: () => AutoMovieArchetypeBow.create({ location: { file: "src/executable/cases/carriedCases.ts", line: 124, column: 19 }, kind: "longbow", nockHeight: 0.012 }, 1),
    promises: [
      {
        name: "the longbow stands braced on its lower tip",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the bow's mass is its recorded mass dimension",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
        within: 1e-9,
      },
    ],
  },
  "carried-arrow": {
    create: () =>
      AutoMovieArchetypeArrow.create(
        {
          location: {
            file: "src/executable/cases/carriedCases.ts",
            line: 149,
            column: 7,
          },
          ...PROJECTILE_INPUTS.arrow,
        },
        1,
      ),
    promises: [
      {
        name: "the arrow stands from its nock at the origin to its point at its length",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "point" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
      {
        name: "the nock socket faces down along -Y",
        read: { type: "angle", from: { site: "nock", axis: "y" }, to: "y" },
        equals: 180,
        within: 1e-6,
      },
      {
        name: "the point faces up along +Y",
        read: { type: "angle", from: { site: "point", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "carried-arrow-headed": {
    create: () =>
      AutoMovieArchetypeArrow.create(
        {
          location: {
            file: "src/executable/cases/carriedCases.ts",
            line: 189,
            column: 7,
          },
          model: "az472",
          length: 0.8,
          diameter: 0.012,
          pinch: 0.02,
          head: { length: 0.07, width: 0.016, mass: 0.012 },
          fletching: { length: 0.18, height: 0.013, place: 0.05, mass: 0.003 },
        },
        1,
      ),
    promises: [
      {
        name: "the point ends the arrow at its length",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "point" },
          along: "y",
        },
        equals: 0.8,
        within: 1e-9,
      },
      {
        name: "the head stands on the shaft's end",
        read: { type: "gap", from: ["shaft"], to: ["head"] },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the feathers start their place ahead of the nock",
        read: {
          type: "distance",
          from: { site: "nock" },
          to: { parts: ["vane-0"], align: { y: "min" } },
          along: "y",
        },
        equals: 0.05,
        within: 1e-9,
      },
      {
        name: "a feather stands its height off the shaft",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["vane-0"], align: { z: "max" } },
          along: "z",
        },
        equals: 0.019,
        within: 1e-9,
      },
      {
        name: "head and feathers are parts of the arrow's mass",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
        within: 1e-9,
      },
    ],
  },
  "carried-shield-round": {
    create: () =>
      AutoMovieArchetypeShield.create(
        {
          location: {
            file: "src/executable/cases/carriedCases.ts",
            line: 188,
            column: 7,
          },
          ...BLADE_PROP_INPUTS.shield.round,
        },
        1,
      ),
    promises: [
      {
        name: "the shield's face looks out along +Z",
        read: { type: "angle", from: { site: "face", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the face spans the shield's diameter across and high",
        read: { type: "size", site: "face", of: "width" },
        equals: { read: { type: "dimension", id: "diameter" } },
        within: 1e-9,
      },
      {
        name: "the face is as high as its diameter",
        read: { type: "size", site: "face", of: "depth" },
        equals: { read: { type: "dimension", id: "diameter" } },
        within: 1e-9,
      },
      {
        name: "the slung socket faces the wearer behind the shield at -Z",
        read: { type: "angle", from: { site: "slung", axis: "y" }, to: "z" },
        equals: 180,
        within: 1e-6,
      },
    ],
  },
  "carried-shield-buckler-specimen": {
    create: () => fistBuckler(),
    promises: [
      MASS_PROMISE,
      partReaches("binding", "x", "max", 0.15),
      partReaches("board", "x", "max", 0.147),
      partReaches("boss", "z", "min", 0.00075),
      partReaches("boss", "z", "max", 0.04575),
      partReaches("grip", "z", "max", -0.00075),
      {
        name: "the fist has the width of its hole on the grip",
        read: { type: "size", site: "grip", of: "length" },
        equals: 0.1,
        within: 1e-9,
      },
    ],
  },
  "carried-shield-strapped-long-arm": {
    create: () => longArmed(),
    promises: [
      MASS_PROMISE,
      partReaches("grip", "x", "center", 0.2),
      partReaches("grip", "z", "max", -0.0575),
      partReaches("grip-low", "z", "max", -0.0175),
      partReaches("forearm-strap", "x", "center", -0.15),
      partReaches("forearm-strap", "z", "max", -0.1275),
      partReaches("strap-high", "y", "min", 0.065),
      partReaches("strap-low", "y", "max", -0.065),
      ...placedAt("forearm", { x: -0.15, y: 0, z: -0.1275 }),
    ],
  },
  ...faultyCases(fistBuckler, {
    "carried-shield-boss-inside-its-hole": [
      { holeRadius: 0.06 },
      "The boss's edge sits on the board round the hand's hole.",
    ],
    "carried-shield-grip-through-its-hole": [
      { gripLength: 0.09 },
      "The grip spans the hand's hole.",
    ],
    "carried-shield-grip-past-its-edge": [
      { gripLength: 0.3 },
      "over the edge of a face of",
    ],
    "carried-shield-plain-edge-with-a-binding": [
      { edge: "plain" },
      OTHER_KIND_REASON,
    ],
    "carried-shield-buckler-with-a-forearm-loop": [
      { armRoom: 0.1 },
      OTHER_KIND_REASON,
    ],
  }),
  ...faultyCases(longArmed, {
    "carried-shield-loop-past-its-edge": [
      { strapOffset: 0.4 },
      "over the edge of a face of",
    ],
  }),
  "carried-holster-low-ride": {
    create: () =>
      AutoMovieArchetypeHolster.create(
        {
          location: {
            file: "src/executable/cases/carriedCases.ts",
            line: 217,
            column: 7,
          },
          kind: "holster",
          model: "lowRide",
          ...COSTUME_INPUTS.holster,
        },
        1,
      ),
    promises: [
      {
        name: "the belt loop hangs at the origin",
        read: { type: "distance", from: { at: {} }, to: { site: "belt" } },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the pistol's butt stands its ride above the belt line",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "socket" },
          along: "y",
        },
        equals: {
          read: { type: "dimension", id: "ride" },
          plus: -COSTUME_INPUTS.holster.exposed,
        },
        within: 1e-9,
      },
      {
        name: "the handgun socket faces up",
        read: { type: "angle", from: { site: "socket", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "carried-magazine-pistol": {
    create: () =>
      AutoMovieArchetypeMagazine.create(
        {
          location: {
            file: "src/executable/cases/carriedCases.ts",
            line: 258,
            column: 7,
          },
          kind: "pistol",
        },
        1,
      ),
    promises: [
      {
        name: "the magazine stands on its base plate",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the magazine is its length tall",
        read: { type: "extent", along: "y" },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
      {
        name: "the feed lips top the magazine at its length",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "feed" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
      {
        name: "the feed lips face up",
        read: { type: "angle", from: { site: "feed", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "carried-magazine-pistol-loaded": {
    create: () =>
      AutoMovieArchetypeMagazine.create(
        {
          location: {
            file: "src/executable/cases/carriedCases.ts",
            line: 320,
            column: 7,
          },
          kind: "pistol",
          loaded: true,
        },
        1,
      ),
    promises: [
      {
        name: "a full magazine weighs its rounds more than its empty mass",
        read: { type: "mass" },
        equals: {
          read: { type: "dimension", id: "mass" },
          plus: AutoMovieArchetypeMagazine.ROUNDS.pistol,
        },
        within: 1e-9,
      },
      {
        name: "its topmost round lies under the lips",
        read: {
          type: "distance",
          from: { parts: ["round"], align: { y: "max" } },
          to: { parts: ["leftLip"], align: { y: "min" } },
          along: "y",
        },
        equals: AutoMovieArchetypeMagazine.REFERENCE.pistol.followerDrop!,
        within: 2e-4,
      },
    ],
  },
  "carried-magazine-rifle-specimen": {
    create: () => magazineOf({}),
    promises: [
      {
        name: "the magazine is as long as its author measured it",
        read: { type: "extent", along: "y" },
        equals: RIFLE_MAGAZINE.length,
        within: 1e-9,
      },
      {
        name: "the bend is a part of its depth",
        read: { type: "extent", along: "z" },
        equals: RIFLE_MAGAZINE.depth,
        within: 1e-9,
      },
      {
        name: "the base lies as far ahead of the feed as its author bent it",
        read: {
          type: "distance",
          from: { site: "feed" },
          to: { site: "base" },
          along: "z",
        },
        equals: RIFLE_MAGAZINE.curve,
        within: 1e-9,
      },
      {
        name: "the full magazine weighs its box and its rounds",
        read: { type: "mass" },
        equals: RIFLE_MAGAZINE.mass + RIFLE_MAGAZINE.rounds,
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(magazineOf, {
    "carried-magazine-specimen-without-a-width": [
      { width: undefined },
      "The specimen has a width.",
    ],
    "carried-magazine-with-a-round-wider-than-it-is": [
      { roundDiameter: 0.024 },
      "A round lies between the walls.",
    ],
    "carried-magazine-with-lips-that-meet": [
      { lip: 0.012 },
      "The lips leave the feed open between them.",
    ],
    "carried-magazine-empty-with-a-round": [
      { loaded: false },
      OTHER_KIND_REASON,
    ],
  }),
  "carried-weapon-loop": {
    create: () =>
      AutoMovieArchetypeWeaponLoop.create(
        {
          location: {
            file: "src/executable/cases/carriedCases.ts",
            line: 294,
            column: 7,
          },
          kind: "belt",
          ...COSTUME_INPUTS.beltLoop,
        },
        1,
      ),
    promises: [
      {
        name: "the opening stands at the top facing up",
        read: { type: "angle", from: { site: "socket", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the belt faces the wearer on -X",
        read: { type: "angle", from: { site: "belt", axis: "y" }, to: "x" },
        equals: 180,
        within: 1e-6,
      },
    ],
  },
  "carried-projectile-ball": {
    create: () =>
      AutoMovieArchetypeProjectile.create(
        {
          location: {
            file: "src/executable/cases/carriedCases.ts",
            line: 302,
            column: 7,
          },
          kind: "ball",
          ...PROJECTILE_INPUTS.ball,
        },
        1,
      ),
    promises: [
      {
        name: "the ball rests on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the ball spans its diameter",
        read: { type: "extent", along: "x" },
        equals: { read: { type: "dimension", id: "diameter" } },
        within: 1e-9,
      },
      {
        name: "the body grip closes on the ball at its centre",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "body" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "diameter" }, times: 0.5 },
        within: 1e-9,
      },
      {
        name: "the body grip spans the ball's diameter",
        read: { type: "size", site: "body", of: "aperture" },
        equals: { read: { type: "dimension", id: "diameter" } },
        within: 1e-9,
      },
    ],
  },
  "carried-stage-blade-carrier": {
    create: () =>
      AutoMovieArchetypeStageBladeCarrier.create(
        {
          location: {
            file: "src/executable/cases/carriedCases.ts",
            line: 373,
            column: 7,
          },
          kind: "scabbard",
          ...COSTUME_INPUTS.scabbard,
        },
        1,
      ),
    promises: [
      {
        name: "the scabbard stands on its chape at the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the scabbard spans its length",
        read: { type: "extent", along: "y" },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
      {
        name: "the slot is closed by a tip as thick as the wall",
        read: { type: "extent", parts: ["tip"], along: "y" },
        equals: { read: { type: "dimension", id: "wall" } },
        within: 1e-9,
      },
      {
        name: "the slot is the body's width less two walls",
        read: { type: "extent", parts: ["tip"], along: "z" },
        equals: {
          read: { type: "dimension", id: "width" },
          plus: -2 * COSTUME_INPUTS.scabbard.wall,
        },
        within: 1e-9,
      },
      {
        name: "the mouth opens at the scabbard's length",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "mouth" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
      {
        name: "the mouth faces up",
        read: { type: "angle", from: { site: "mouth", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "carried-stage-holster": {
    create: () =>
      AutoMovieArchetypeStageHolster.create(
        {
          location: {
            file: "src/executable/cases/carriedCases.ts",
            line: 422,
            column: 7,
          },
          model: "lowRide",
          ...COSTUME_INPUTS.holster,
        },
        1,
      ),
    promises: [
      {
        name: "the belt hook stands at the origin",
        read: { type: "distance", from: { at: {} }, to: { site: "belt" } },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the pistol's butt stands its ride above the belt",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "socket" },
          along: "y",
        },
        equals: {
          read: { type: "dimension", id: "ride" },
          plus: -COSTUME_INPUTS.holster.exposed,
        },
        within: 1e-9,
      },
      {
        name: "the hanger reaches from the loop to the pouch's lower end",
        read: {
          type: "distance",
          from: { parts: ["hanger"], align: { y: "min" } },
          to: { parts: ["pouch"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the socket faces up",
        read: { type: "angle", from: { site: "socket", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "carried-stage-holster-closed-faulty": {
    create: () =>
      AutoMovieArchetypeStageHolster.create(
        {
          location: {
            file: "src/executable/cases/carriedCases.ts",
            line: 422,
            column: 7,
          },
          model: "midRide",
          ...COSTUME_INPUTS.holster,
          wall: 0.021,
        },
        1,
      ),
    faults: true,
  },
  "carried-stage-holster-strapped": {
    create: () =>
      AutoMovieArchetypeStageHolster.create(
        {
          location: { file: "src/executable/cases/carriedCases.ts", line: 855, column: 7 },
          model: "lowRide",
          ...COSTUME_INPUTS.holster,
          strap: { open: 90 },
        },
        1,
      ),
    state: travelEndState("snap"),
    promises: [
      travelPromise("snap"),
      // The hinge lies 47 mm out and 20 mm below a mouth 88.1 mm under the belt.
      partReaches("strapTop", "x", "max", 0.097),
      partReaches("strapTop", "y", "max", -0.0661),
      partReaches("strapTab", "y", "max", -0.0601),
    ],
  },
  "weapon-rack-own-sizes": {
    create: () =>
      AutoMovieArchetypeWeaponRack.create({
        location: { file: "src/executable/cases/carriedCases.ts", line: 952, column: 7 },
        sizes: "specimen",
        width: 0.8,
        depth: 0.3,
        height: 0.9,
        base: 0.04,
        post: 0.05,
        mass: 10,
      }),
    promises: [
      ...placedAt("slot1", { x: -7 / 24, y: 0.03, z: 0 }),
      ...placedAt("rail1", { x: -7 / 24, y: 0.875, z: 0.013 }),
      partReaches("seats", "y", "max", 0.04),
      partReaches("leftPost", "y", "max", 0.85),
      partReaches("tooth-0", "z", "max", 0.025),
    ],
  },
  "weapon-rack-posts-meet-faulty": {
    create: () =>
      AutoMovieArchetypeWeaponRack.create({
        location: { file: "src/executable/cases/carriedCases.ts", line: 973, column: 7 },
        sizes: "specimen",
        width: 0.3,
        depth: 0.3,
        height: 0.9,
        base: 0.04,
        post: 0.2,
        mass: 10,
      }),
    faults: true,
  },
  "carried-stage-quiver-own-sizes": {
    create: () =>
      AutoMovieArchetypeStageQuiver.create({
        location: { file: "src/executable/cases/carriedCases.ts", line: 875, column: 7 },
        length: 0.62,
        diameter: 0.12,
        wall: 0.005,
        slots: 5,
        mass: 0.8,
      }),
    promises: [
      partReaches("tube", "x", "max", 0.06),
      partReaches("tube", "y", "max", 0.62),
      ...placedAt("slot5", { y: 0.005 }),
      ...placedAt("strap", { x: -0.06, y: 0.31 }),
    ],
  },
  "carried-stage-quiver-solid-faulty": {
    create: () =>
      AutoMovieArchetypeStageQuiver.create({
        location: { file: "src/executable/cases/carriedCases.ts", line: 892, column: 7 },
        ...COSTUME_INPUTS.quiver,
        wall: 0.045,
      }),
    faults: true,
  },
  "carried-stage-scabbard-solid-faulty": {
    create: () =>
      AutoMovieArchetypeStageBladeCarrier.create({
        location: { file: "src/executable/cases/carriedCases.ts", line: 901, column: 7 },
        kind: "scabbard",
        blade: "knight",
        ...COSTUME_INPUTS.scabbard,
        wall: 0.01,
      }),
    faults: true,
  },
  "carried-stage-quiver": {
    create: () =>
      AutoMovieArchetypeStageQuiver.create(
        {
          location: {
            file: "src/executable/cases/carriedCases.ts",
            line: 460,
            column: 7,
          },
          ...COSTUME_INPUTS.quiver,
        },
        3,
      ),
    promises: [
      {
        name: "the quiver stands on its bottom",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the quiver spans its length",
        read: { type: "extent", along: "y" },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
      {
        name: "an arrow stands on the quiver's bottom, a wall above the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "slot1" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "wall" } },
        within: 1e-9,
      },
      {
        name: "the top socket opens at the quiver's length",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "socket" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
      {
        name: "the socket faces up",
        read: { type: "angle", from: { site: "socket", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "carried-stage-hand-bow": {
    create: () =>
      AutoMovieArchetypeStageHandBowProp.create({ location: { file: "src/executable/cases/carriedCases.ts", line: 435, column: 7 }, kind: "longbow", nockHeight: 0.012 }, 1),
    promises: [
      {
        name: "the display bow stands on its lower tip",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the display bow weighs its mass dimension",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
        within: 1e-9,
      },
    ],
  },
  "carried-stage-stock-bow": {
    create: () => AutoMovieArchetypeStageStockBowProp.create({ location: { file: "src/executable/cases/carriedCases.ts", line: 457, column: 19 }, triggerTravel: 0.004, spanning: "cranequin" }, 1),
    promises: [
      {
        name: "the crossbow's stock butt stands at the origin along the stock",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "butt" },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the crossbow weighs its mass dimension",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
        within: 1e-9,
      },
      {
        name: "a shod foot's height is free between the fore-end and the tread",
        read: {
          type: "distance",
          from: { parts: ["foreStock"], align: { z: "max" } },
          to: { site: "stirrup" },
          along: "z",
        },
        least: 0.09,
      },
      {
        name: "the tread faces back toward the stock",
        read: { type: "angle", from: { site: "stirrup", axis: "y" }, to: "z" },
        equals: 180,
        within: 1e-6,
      },
    ],
  },
  "carried-stage-hand-bow-specimen": {
    create: () =>
      AutoMovieArchetypeStageHandBowProp.create({
        location: {
          file: "src/executable/cases/carriedCases.ts",
          line: 710,
          column: 7,
        },
        kind: "horseBow",
        sizes: "specimen",
        length: 1.05,
        depth: 0.03,
        riserLength: 0.2,
        brace: 0.17,
        nockHeight: 0.01,
        mass: 0.4,
        draw: 180,
        build: { riser: 1.4, drawLength: 0.7 },
      }),
    promises: [
      {
        name: "the string rests its brace height off the grip",
        read: {
          type: "distance",
          from: { parts: ["grip"], align: { z: "max" } },
          to: { site: "nock" },
          along: "z",
        },
        equals: 0.17,
        within: 1e-9,
      },
      {
        name: "the bow spans its length from tip to tip",
        read: { type: "extent", along: "y" },
        least: 1.05,
      },
      {
        name: "the bow weighs its mass",
        read: { type: "mass" },
        equals: 0.4,
        within: 1e-9,
      },
    ],
  },
  "carried-stage-stock-bow-specimen": {
    create: () =>
      AutoMovieArchetypeStageStockBowProp.create({
        location: {
          file: "src/executable/cases/carriedCases.ts",
          line: 748,
          column: 7,
        },
        sizes: "specimen",
        length: 0.65,
        depth: 0.05,
        brace: 0.1,
        mass: 3.2,
        triggerTravel: 0.006,
        spanning: "cranequin",
        build: {
          stock: 0.8,
          nut: 0.3,
          rest: 0.13,
          travel: 0.11,
          axle: 0.2,
          handle: 0.18,
        },
      }),
    state: { crank: 180 },
    promises: [
      {
        name: "the stock and the fore-stock are as long as the author gave",
        read: {
          type: "distance",
          from: { site: "butt" },
          to: { parts: ["foreStock"], align: { z: "max" } },
          along: "z",
        },
        equals: 0.8,
        within: 1e-9,
      },
      {
        name: "half a turn takes the grip as far ahead of the axle as it lay behind",
        read: {
          type: "distance",
          from: { parts: ["gearCase"] },
          to: { parts: ["crankGrip"] },
          along: "z",
        },
        equals: 0.18,
        within: 1e-6,
      },
      {
        name: "the arm turns above the string",
        read: {
          type: "distance",
          from: { site: "nock" },
          to: { parts: ["crankArm"], align: { y: "min" } },
          along: "y",
        },
        least: 0.02,
      },
    ],
  },
  "carried-stage-shaft-token": {
    create: () =>
      AutoMovieArchetypeStageShaftToken.create(
        {
          location: {
            file: "src/executable/cases/carriedCases.ts",
            line: 506,
            column: 7,
          },
          kind: "arrow",
          ...PROJECTILE_INPUTS.arrow,
        },
        1,
      ),
    promises: [
      {
        name: "the token stands from its nock at the origin to its tip at its length",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "tip" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
      {
        name: "the nock sits at the origin",
        read: { type: "distance", from: { at: {} }, to: { site: "nock" } },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "carried-stage-shaft-token-fletched": {
    create: () => fletchedShaft({}),
    promises: [
      MASS_PROMISE,
      {
        name: "the head ends the arrow at its author's length",
        read: { type: "distance", from: { at: {} }, to: { site: "tip" }, along: "y" },
        equals: PROJECTILE_INPUTS.arrowSpecimen.length,
        within: 1e-9,
      },
      {
        name: "the first feather stands off the shaft by its height",
        read: { type: "distance", from: { at: {} }, to: { parts: ["vane-0"], align: { z: "max" } }, along: "z" },
        equals: PROJECTILE_INPUTS.arrowSpecimen.diameter / 2 + PROJECTILE_INPUTS.arrowSpecimen.fletching.height,
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(fletchedShaft, {
    "carried-stage-shaft-token-with-feathers-on-its-head": [
      { fletching: { ...PROJECTILE_INPUTS.arrowSpecimen.fletching, place: 0.69 } },
      "The feathers lie on the shaft behind its head.",
    ],
    "carried-stage-shaft-token-pinched-on-its-head": [
      { pinch: 0.495 },
      "Nocking pinch handle must lie on the shaft behind its head.",
    ],
    "carried-stage-shaft-token-without-a-length": [
      { length: undefined },
      "The specimen has a length.",
    ],
  }),
  "carried-relay-baton": {
    create: () => AutoMovieArchetypeRelayBaton.create({ location: { file: "src/executable/cases/carriedCases.ts", line: 503, column: 19 },  ...SPORT_INPUTS.relayBaton,  }, 4),
    promises: [
      {
        name: "the baton weighs the author's 50 g",
        read: { type: "mass" },
        equals: 0.05,
        within: 1e-9,
      },
      RESTING_PROMISE,
      ...placedAt("front", { x: 0, y: 0.3, z: 0 }),
      ...placedAt("back", { x: 0, y: 0, z: 0 }),
      {
        name: "the grip spans the whole tube",
        read: { type: "size", site: "grip", of: "length" },
        equals: { read: { type: "extent", along: "y" } },
        within: 1e-12,
      },
    ],
  },
  "carried-relay-baton-short": {
    create: () =>
      relayBaton({ length: 0.28, diameter: 0.038, wall: 0.001, mass: 0.13, material: "wood" }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      partReaches("tube", "y", "max", 0.28),
      partReaches("tube", "x", "max", 0.019),
      ...placedAt("grip", { x: 0, y: 0.14, z: 0 }),
    ],
  },
  "carried-relay-baton-outside-the-rules": {
    create: () => relayBaton({ mass: 0.04, length: 0.31 }),
    promises: [MASS_PROMISE, partReaches("tube", "y", "max", 0.31)],
  },
  ...faultyCases(relayBaton, {
    "carried-relay-baton-without-mass": [
      { mass: 0 },
      "Value outside Weigh the baton.",
    ],
    "carried-relay-baton-wall-past-middle": [
      { wall: 0.021 },
      "The baton is a hollow tube.",
    ],
  }),
};
