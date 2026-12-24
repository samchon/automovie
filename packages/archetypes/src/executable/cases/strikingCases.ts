import { COSTUME_INPUTS } from "./internal/COSTUME_INPUTS";
import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";
import { AutoMovieArchetypeCricketBat } from "../../models/sport/equipment/AutoMovieArchetypeCricketBat";
import { AutoMovieArchetypeCricketWicket } from "../../models/sport/field/AutoMovieArchetypeCricketWicket";
import { AutoMovieArchetypeCue } from "../../models/sport/equipment/AutoMovieArchetypeCue";
import { AutoMovieArchetypeFieldHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeFieldHockeyStick";
import { AutoMovieArchetypeGolfClub } from "../../models/sport/equipment/AutoMovieArchetypeGolfClub";
import { AutoMovieArchetypeGolfTee } from "../../models/sport/equipment/AutoMovieArchetypeGolfTee";
import { AutoMovieArchetypeIceHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeIceHockeyStick";
import { AutoMovieArchetypeKendoArmour } from "../../models/sport/equipment/AutoMovieArchetypeKendoArmour";
import { AutoMovieArchetypeClub } from "../../models/weapons/AutoMovieArchetypeClub";
import { BLADE_PROP_INPUTS } from "./internal/BLADE_PROP_INPUTS";
import { AutoMovieArchetypePell } from "../../models/weapons/AutoMovieArchetypePell";
import { AutoMovieArchetypePolearm } from "../../models/weapons/AutoMovieArchetypePolearm";
import { AutoMovieArchetypeBaseballBat } from "../../models/sport/equipment/AutoMovieArchetypeBaseballBat";
import { AutoMovieArchetypePracticeBaton } from "../../models/weapons/AutoMovieArchetypePracticeBaton";
import { AutoMovieArchetypeStageBladeProp } from "../../models/props/equipment/AutoMovieArchetypeStageBladeProp";
import { AutoMovieArchetypeStageFittedCarrier } from "../../models/props/equipment/AutoMovieArchetypeStageFittedCarrier";
import { AutoMovieArchetypeStageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";
import { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";
import { AutoMovieArchetypeWeaponRack } from "../../models/weapons/AutoMovieArchetypeWeaponRack";
import { CRICKET_WICKET_SOURCE } from "../../internal/sport-implements/CRICKET_WICKET_SOURCE";
import type { IArchetypePromise } from "./IArchetypePromise";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { faultyCases } from "./internal/faultyCases";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

/** The pell of the fixtures with changes laid over it. */
function pellOf(
  change: Partial<AutoMovieArchetypePell.IParams>,
): ReturnType<typeof AutoMovieArchetypePell.create> {
  return AutoMovieArchetypePell.create({
    location: { file: "src/executable/cases/strikingCases.ts", line: 60, column: 10 },
    ...BLADE_PROP_INPUTS.pell,
    ...change,
  }, 1);
}

/** A Pattern 1894 lance with changes laid over it. */
const lance = (
  changes: Partial<AutoMovieArchetypePolearm.IKindParams<"lance">> = {},
) =>
  AutoMovieArchetypePolearm.create(
    {
      location: { file: FILE, line: 50, column: 3 },
      ...BLADE_PROP_INPUTS.polearm.lance,
      ...changes,
    },
    1,
  );

/** A short spear with a broad head, every size its author's. */
const boarSpear = (
  changes: Partial<AutoMovieArchetypePolearm.IKindParams<"spear">> = {},
) =>
  AutoMovieArchetypePolearm.create({
    location: { file: FILE, line: 64, column: 3 },
    kind: "spear",
    model: "specimen",
    length: 1.9,
    diameter: 0.032,
    mass: 2.1,
    headLength: 0.42,
    headWidth: 0.09,
    headThickness: 0.012,
    headMass: 0.6,
    socketLength: 0.16,
    socketShare: 0.4,
    neckWidth: 0.024,
    bladeWidest: 0.22,
    pointWidth: 0.003,
    ...changes,
  });

/** A padded sabre with a small bell and a deep bow. */
const paddedSabre = (
  changes: Partial<AutoMovieArchetypeStageBladeProp.IParams> = {},
) =>
  AutoMovieArchetypeStageBladeProp.create({
    location: { file: FILE, line: 90, column: 3 },
    kind: "sabre",
    length: 1,
    mass: 0.3,
    gripLength: 0.15,
    gripDiameter: 0.03,
    bladeWidth: 0.04,
    bladeThickness: 0.02,
    shoulder: 0.8,
    shoulderWidth: 0.03,
    tipDiameter: 0.02,
    guardWidth: 0.12,
    guardThickness: 0.01,
    guardDepth: 0.04,
    edgeStart: 0.3,
    bowReach: 0.055,
    ...changes,
  });

/** A broad curved sword with a bow and a flat cap, every figure its author's. */
const ownSword = (
  build: Partial<AutoMovieArchetypeSword.IShape> = {},
  changes: Partial<AutoMovieArchetypeSword.IKindParams<"katana">> = {},
) =>
  AutoMovieArchetypeSword.create({
    location: { file: FILE, line: 112, column: 3 },
    kind: "katana",
    bladeLength: 0.6,
    bladeWidth: 0.05,
    hiltLength: 0.16,
    balance: 0.1,
    mass: 1.1,
    ...changes,
    build: {
      curve: 0.05,
      thickness: 0.008,
      narrowing: 0.8,
      pointLength: 0.2,
      guardForm: "cross",
      guard: 0.12,
      guardHeight: 0.01,
      guardWidth: 0.02,
      bow: { reach: 0.055, radius: 0.003, knee: 0.5, share: 0.1 },
      hilt: [0.4, 0.3, 0.2],
      grip: 0.028,
      pommel: 0.02,
      cap: 0.015,
      ...build,
    },
  });

/** A padded long prop of its kind's own shares with changes laid over it. */
const padded = (
  changes: Partial<AutoMovieArchetypeStageWeaponProp.IParams> &
    Pick<AutoMovieArchetypeStageWeaponProp.IParams, "kind">,
) =>
  AutoMovieArchetypeStageWeaponProp.create({
    location: { file: FILE, line: 114, column: 3 },
    height: 2,
    mass: 0.6,
    ...changes,
  });

/** A carrier for a sword of 1.2 m with changes laid over it. */
const swordCarrier = (
  changes: Partial<AutoMovieArchetypeStageFittedCarrier.IParams> = {},
) =>
  AutoMovieArchetypeStageFittedCarrier.create({
    location: { file: FILE, line: 126, column: 3 },
    display: 1.2,
    mass: 0.3,
    ...changes,
  });

/** One inch, metres. */
const INCH: number = 0.0254;

const FILE: string = "src/executable/cases/strikingCases.ts";

/** What an ice hockey stick of the rule's greatest sizes and an ordinary lie keeps. */
const ICE_STICK_PROMISES: readonly IArchetypePromise[] = [
  {
    name: "the stick is the rule's 1.63 m from its heel to its end",
    read: {
      type: "distance",
      from: { at: {} },
      // The grip's middle lies half of the bare shaft below its end.
      to: { site: "grip", offset: { x: (1.63 - 0.08) / 2 } },
    },
    equals: 1.63,
    within: 1e-9,
  },
  {
    name: "the blade reaches 0.32 m from the heel to the toe",
    read: {
      type: "distance",
      from: { at: {} },
      to: { parts: ["blade"], align: { x: "max" } },
      along: "x",
    },
    // The toe's end stands a little askew, as the blade curves 3 cm forward.
    equals: 0.32,
    within: 3e-3,
  },
  RESTING_PROMISE,
];

/** One piece of kendo armour at the usual sizes, but for what is changed. */
const kendo = (
  kind: AutoMovieArchetypeKendoArmour.Kind,
  changes: Partial<AutoMovieArchetypeKendoArmour.IParams> = {},
) =>
  AutoMovieArchetypeKendoArmour.create({
    location: { file: FILE, line: 72, column: 3 },
    ...SPORT_INPUTS[kind],
    kind,
    ...changes,
  });

const wicket = (changes: Partial<AutoMovieArchetypeCricketWicket.IParams>) =>
  AutoMovieArchetypeCricketWicket.create(
    {
      location: { file: FILE, line: 1, column: 1 },
      ...SPORT_INPUTS.cricketWicket,
      ...changes,
    },
    4,
  );

/** A youth's bat, smaller than the Laws' largest. */
const youthBat = (changes: Partial<AutoMovieArchetypeCricketBat.IParams> = {}) =>
  AutoMovieArchetypeCricketBat.create({
    location: { file: FILE, line: 34, column: 3 },
    mass: 0.9,
    length: 0.8,
    head: 0.5,
    width: 0.1,
    depth: 0.055,
    edge: 0.03,
    swell: 0.18,
    toeDepth: 0.03,
    shoulder: 0.04,
    shoulderDepth: 0.03,
    camber: 0.003,
    crown: 0.04,
    ridge: 0.012,
    bow: 0.01,
    handleDiameter: 0.028,
    ...changes,
  });

/** A youth's bat whose barrel narrows to its tip, held low. */
const shortBat = (changes: Partial<AutoMovieArchetypeBaseballBat.IParams> = {}) =>
  AutoMovieArchetypeBaseballBat.create({
    location: { file: FILE, line: 88, column: 3 },
    model: "specimen",
    length: 0.76,
    mass: 0.62,
    diameter: 0.057,
    handleDiameter: 0.022,
    knobDiameter: 0.045,
    knobLength: 0.018,
    handleLength: 0.26,
    barrelLength: 0.22,
    hands: 0.2,
    sweet: 0.13,
    tipDiameter: 0.045,
    tipLength: 0.05,
    ...changes,
  });

/** A short thin baton held high. */
const shortBaton = (
  changes: Partial<AutoMovieArchetypePracticeBaton.IParams> = {},
) =>
  AutoMovieArchetypePracticeBaton.create({
    location: { file: FILE, line: 111, column: 3 },
    model: "specimen",
    length: 0.5,
    mass: 0.4,
    diameter: 0.028,
    hold: 0.1,
    gripLength: 0.1,
    sweet: 0.09,
    ...changes,
  });

/** A short field hockey stick with a long hook. */
const hookedStick = (
  changes: Partial<AutoMovieArchetypeFieldHockeyStick.IParams> = {},
) =>
  AutoMovieArchetypeFieldHockeyStick.create({
    location: { file: FILE, line: 56, column: 3 },
    mass: 0.52,
    length: 0.92,
    head: 0.09,
    width: 0.045,
    depth: 0.022,
    toeLength: 0.12,
    handleDiameter: 0.032,
    gripLength: 0.25,
    ...changes,
  });

/** A right shooter's straight stick, whose shaft stands square to its blade. */
const uprightStick = (
  changes: Partial<AutoMovieArchetypeIceHockeyStick.IParams> = {},
) =>
  AutoMovieArchetypeIceHockeyStick.create({
    location: { file: FILE, line: 72, column: 3 },
    mass: 0.45,
    hand: "right",
    length: 1.45,
    reach: 0.29,
    head: 0.06,
    width: 0.028,
    depth: 0.02,
    curve: 0,
    lie: 90,
    neck: 0.07,
    bladeThickness: 0.012,
    ...changes,
  });

/** A left-handed player's short iron with a stated lie. */
const leftIron = (changes: Partial<AutoMovieArchetypeGolfClub.IParams> = {}) =>
  AutoMovieArchetypeGolfClub.create({
    location: { file: FILE, line: 36, column: 3 },
    kind: "iron",
    hand: "left",
    length: 0.93,
    loft: 35,
    lie: 60,
    headWidth: 0.08,
    headDepth: 0.015,
    headHeight: 0.05,
    headDensity: 3,
    hoselDiameter: 0.016,
    hoselLength: 0.06,
    shaftDiameter: 0.009,
    gripDiameter: 0.023,
    gripLength: 0.25,
    mass: 0.42,
    ...changes,
  });

/** A tall tee pushed into the turf. */
const tallTee = (changes: Partial<AutoMovieArchetypeGolfTee.IParams> = {}) =>
  AutoMovieArchetypeGolfTee.create({
    location: { file: FILE, line: 58, column: 3 },
    density: 700,
    height: 0.03,
    buried: 0.04,
    stem: 0.002,
    head: 0.007,
    seat: 0.004,
    lip: 0.001,
    lipWidth: 0.0005,
    flare: 0.008,
    point: 0.0006,
    ...changes,
  });

/** A short cue whose butt is longer than its shaft is thick at the joint. */
const shortCue = (changes: Partial<AutoMovieArchetypeCue.IParams> = {}) =>
  AutoMovieArchetypeCue.create({
    location: { file: FILE, line: 75, column: 3 },
    buttSize: "skinny",
    shaft: "12.5mm",
    mass: 0.54,
    length: 1.42,
    buttLength: 0.7,
    joint: 0.022,
    collar: 0.025,
    pin: 0.009,
    taper: 0.25,
    ferrule: 0.02,
    leather: 0.007,
    ...changes,
  });

/** The sticks, bats and clubs that strike, and the wicket they strike at. */
export const strikingCases: Readonly<Record<string, IArchetypeCase>> = {
  "sport-cricket-bat": {
    create: () => AutoMovieArchetypeCricketBat.create({ location: { file: "src/executable/cases/strikingCases.ts", line: 25, column: 19 },  ...SPORT_INPUTS.cricketBat,  }, 3),
    promises: [
      {
        name: "the bat stands at the Law's length with the blade's toe on the floor",
        read: { type: "extent", along: "y" },
        equals: 0.9652,
        within: 1e-9,
      },
      {
        name: "the blade is cut at the Law's width",
        read: { type: "extent", parts: ["blade"], along: "x" },
        equals: 0.108,
        within: 1e-9,
      },
    ],
  },
  "sport-cricket-bat-youth": {
    create: () => youthBat(),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      partReaches("handle", "y", "min", 0.5),
      partReaches("handle", "y", "max", 0.8),
      partReaches("handle", "x", "center", 0),
      partReaches("handle", "z", "center", 0),
      partReaches("blade", "x", "max", 0.05),
      // The toe's face lies ahead of the swell's by the bow, whose spine stands
      // the blade's thickness behind it.
      partReaches("blade", "z", "max", 0.015),
      partReaches("blade", "z", "min", 0.015 - 0.01 - 0.055),
    ],
  },
  "sport-cricket-bat-longer-than-the-laws": {
    create: () => youthBat({ length: 0.97 }),
    promises: [RESTING_PROMISE, partReaches("handle", "y", "max", 0.97)],
  },
  "sport-cricket-bat-long-handle": {
    create: () => youthBat({ head: 0.35 }),
    promises: [
      RESTING_PROMISE,
      partReaches("handle", "y", "min", 0.35),
      partReaches("handle", "y", "max", 0.8),
    ],
  },
  ...faultyCases(youthBat, {
    "sport-cricket-bat-without-spine": [
      { edge: 0.04, depth: 0.035 },
      "The spine stands behind the edges.",
    ],
  }),
  "sport-cricket-wicket": {
    create: () => AutoMovieArchetypeCricketWicket.create({ location: { file: "src/executable/cases/strikingCases.ts", line: 42, column: 19 },  ...SPORT_INPUTS.cricketWicket,  }, 4),
    promises: [
      {
        name: "the outer edges of the stumps stand 9 in apart",
        read: {
          type: "extent",
          parts: ["leftStump", "middleStump", "rightStump"],
          along: "x",
        },
        equals: 9 * INCH,
        within: 1e-12,
      },
      {
        name: "the stumps' tops are 28 in above the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["middleStumpFront"], align: { y: "max" } },
          along: "y",
        },
        equals: 28 * INCH,
        within: 1e-12,
      },
      {
        name: "a bail lies on the groove of its stumps",
        read: { type: "gap", from: ["leftBailSpigot"], to: ["leftStump"] },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the shorter spigot reaches the middle stump",
        read: { type: "gap", from: ["leftBailSpigot"], to: ["middleStump"] },
        equals: 0,
        within: 1e-9,
      },
      MASS_PROMISE,
    ],
  },
  "sport-cricket-wicket-junior": {
    create: () =>
      wicket({
        kind: "specimen",
        mass: 1,
        height: 0.6858,
        width: 0.2032,
        diameter: 0.032,
        buried: 0.15,
        barrelLength: 0.047,
        longSpigot: 0.03,
        shortSpigot: 0.017,
      }),
    promises: [
      partReaches("leftStump", "x", "min", -0.1016),
      partReaches("rightStump", "x", "max", 0.1016),
      partReaches("middleStump", "y", "min", -0.15),
      partReaches("rightStumpBack", "y", "max", 0.6858),
      // Midway between two stumps, half a spigot above the 6 mm groove's floor.
      ...placedAt("leftBail", { x: -0.0428, y: 0.6838, z: 0 }),
      partReaches("leftBail", "x", "max", -0.0193),
    ],
  },
  "sport-cricket-wicket-without-bails": {
    create: () => wicket({ bails: false }),
    promises: [
      {
        name: "nothing stands above the stumps",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "max" } },
          along: "y",
        },
        equals: 28 * INCH,
        within: 1e-12,
      },
    ],
  },
  ...faultyCases(wicket, {
    "sport-cricket-wicket-too-thick": [
      { diameter: 0.04 },
      `Value outside ${CRICKET_WICKET_SOURCE}`,
    ],
    "sport-cricket-wicket-too-low": [
      { height: 0.7 },
      "Value differs from the one of senior",
    ],
    "sport-cricket-wicket-bails-too-high": [
      { groove: 0.0002 },
      `${CRICKET_WICKET_SOURCE}, a bail at most 1.27 cm above the stumps`,
    ],
    "sport-cricket-wicket-spigot-too-thick": [
      { spigotDiameter: 0.016 },
      "into leftStumpFront",
    ],
    "sport-cricket-wicket-barrel-too-long": [
      { kind: "specimen", height: 0.7, width: 0.2, barrelLength: 0.06, longSpigot: 0.03, shortSpigot: 0.015 },
      "into leftStump",
    ],
    "sport-cricket-wicket-bails-in-each-other": [
      { kind: "specimen", height: 0.7, width: 0.2286, barrelLength: 0.054, longSpigot: 0.035, shortSpigot: 0.05 },
      "into rightBailSpigot",
    ],
  }),
  "sport-cue": {
    create: () => AutoMovieArchetypeCue.create({ location: { file: "src/executable/cases/strikingCases.ts", line: 68, column: 19 },   }, 1),
    promises: [
      {
        name: "the cue is 58 in long",
        read: { type: "extent", along: "x" },
        equals: 58 * INCH,
        within: 1e-12,
      },
      {
        name: "the butt's collar ends at the joint, the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["buttCollar"], align: { x: "max" } },
          along: "x",
        },
        equals: 0,
        within: 1e-12,
      },
    ],
  },
  "sport-cue-short": {
    create: () => shortCue(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      partReaches("butt", "x", "min", -0.7),
      partReaches("butt", "x", "max", -0.025),
      partReaches("butt", "y", "max", 1.205 * INCH),
      partReaches("pin", "x", "max", 0.025),
      partReaches("shaftCollar", "x", "max", 0.025),
      partReaches("shaft", "x", "max", 0.693),
      partReaches("ferrule", "x", "max", 0.713),
      ...placedAt("tip", { x: 0.72, y: 0.6025 * INCH, z: 0 }),
    ],
  },
  "sport-cue-shaft-unscrewed": {
    create: () => shortCue({ piece: "shaft", mass: 0.11 }),
    promises: [
      MASS_PROMISE,
      {
        name: "the shaft alone runs from the joint to the tip",
        read: { type: "extent", along: "x" },
        equals: 0.72,
        within: 1e-9,
      },
      partReaches("shaftCollar", "x", "min", 0),
    ],
  },
  "sport-cue-butt-unscrewed": {
    create: () => shortCue({ piece: "butt", mass: 0.43 }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      {
        name: "the butt alone shows its pin",
        read: { type: "extent", along: "x" },
        equals: 0.725,
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(shortCue, {
    "sport-cue-shaft-all-taper": [
      { taper: 0.7 },
      "The shaft tapers between its collar and its tip.",
    ],
    "sport-cue-butt-all-collar": [
      { collar: 0.75, taper: 0.1, length: 2 },
      "The collar is the butt's end.",
    ],
    "sport-cue-joint-thicker-than-the-butt": [
      { joint: 0.032 },
      "The butt narrows to the joint.",
    ],
    "sport-cue-joint-thinner-than-the-tip": [
      { joint: 0.012 },
      "The shaft narrows to the tip.",
    ],
    "sport-cue-pin-thicker-than-the-joint": [
      { pin: 0.023 },
      "The pin screws into the shaft's collar.",
    ],
  }),
  "sport-field-hockey-stick": {
    create: () => AutoMovieArchetypeFieldHockeyStick.create({ location: { file: "src/executable/cases/strikingCases.ts", line: 90, column: 19 },  ...SPORT_INPUTS.fieldHockey,  }, 3),
    promises: [
      {
        name: "the stick is the rule's 1.05 m long",
        read: { type: "extent", along: "y" },
        equals: 1.05,
        within: 1e-9,
      },
      {
        name: "the head is on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["head"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "sport-field-hockey-stick-hooked": {
    create: () => hookedStick(),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      // The heel's side runs on into the shaft's, and the toe ends its length away.
      partReaches("head", "x", "max", 0.0225),
      partReaches("heel", "x", "max", 0.0225),
      partReaches("toe", "x", "min", 0.0225 - 0.12),
      partReaches("toe", "y", "max", 0.06),
      partReaches("toe", "y", "min", 0),
      // The face is one plane from the toe to the top.
      ...["head", "toe", "heel", "shaft", "handle"].map((part) =>
        partReaches(part, "z", "max", 0),
      ),
      partReaches("toe", "z", "min", -0.022),
      partReaches("handle", "z", "min", -0.032),
      partReaches("handle", "y", "max", 0.92),
      ...placedAt("blade", { x: 0.0225 - 0.06, y: 0.0225, z: 0 }),
    ],
  },
  "sport-field-hockey-stick-broader-than-the-ring": {
    create: () => hookedStick({ width: 0.052 }),
    promises: [RESTING_PROMISE, partReaches("head", "x", "max", 0.026)],
  },
  "sport-field-hockey-stick-square-back": {
    create: () => hookedStick({ width: 0.05, ridge: 0.05, depth: 0.02 }),
    promises: [
      RESTING_PROMISE,
      partReaches("head", "x", "max", 0.025),
      {
        name: "the way across is the diagonal of the breadth and the depth",
        read: { type: "dimension", id: "gauge" },
        equals: Math.hypot(0.05, 0.02),
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(hookedStick, {
    "sport-field-hockey-stick-without-hook": [
      { toeLength: 0.08 },
      "The head turns up round an opening.",
    ],
  }),
  "sport-golf-club-iron": {
    create: () => AutoMovieArchetypeGolfClub.create({ location: { file: "src/executable/cases/strikingCases.ts", line: 112, column: 19 },  ...SPORT_INPUTS.iron, kind: "iron" }, 2),
    promises: [
      {
        name: "the head is soled on the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["head"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-12,
      },
      {
        name: "the shaft rises from the hosel's top",
        read: {
          type: "distance",
          from: { parts: ["hosel"], align: { y: "max" } },
          to: { parts: ["shaft"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-12,
      },
      {
        name: "a mid iron's face leans back 30 degrees",
        read: { type: "angle", from: { site: "face", axis: "y" }, to: "z" },
        equals: 30,
        within: 1e-9,
      },
      {
        name: "the face's side points to the heel, on the player's side",
        read: { type: "angle", from: { site: "face", axis: "x" }, to: "x" },
        equals: 0,
        within: 1e-9,
      },
      partReaches("head", "x", "max", 0),
    ],
  },
  "sport-golf-club-left-lie": {
    create: () => leftIron(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      // The toe hangs 80 mm out at 30 degrees below the heel.
      partReaches("grip", "y", "max", 0.97),
      partReaches("hosel", "x", "center", 0),
      partReaches(
        "head",
        "x",
        "max",
        0.08 * Math.cos(Math.PI / 6) + 0.05 * Math.sin(Math.PI / 6),
      ),
      {
        name: "the stated loft leans the face back whatever the lie",
        read: { type: "angle", from: { site: "face", axis: "y" }, to: "z" },
        equals: 35,
        within: 1e-9,
      },
      {
        name: "the sole leaves the shaft the stated lie",
        read: { type: "angle", from: { site: "face", axis: "x" }, to: "x" },
        equals: 150,
        within: 1e-9,
      },
    ],
  },
  "sport-golf-club-wood-of-its-author": {
    create: () => leftIron({
      kind: undefined, back: "upright", hand: "right", length: 1.08, loft: 15,
      headWidth: 0.1, headDepth: 0.08, headHeight: 0.035, lie: 90,
    }),
    promises: [
      RESTING_PROMISE,
      partReaches("grip", "y", "max", 1.08),
      // The upright back stands half the head behind its middle.
      partReaches("head", "z", "min", -0.04),
    ],
  },
  "sport-golf-club-longer-than-the-rules": {
    create: () => leftIron({ length: 1.3 }),
    promises: [RESTING_PROMISE, partReaches("grip", "y", "max", 1.3)],
  },
  ...faultyCases(leftIron, {
    "sport-golf-club-face-flat": [
      { loft: 90 },
      "Value outside A face stands upright or leans back.",
    ],
    "sport-golf-club-lie-beyond-upright": [
      { lie: 95 },
      "Value outside A shaft stands square to the sole or leans to the player.",
    ],
    "sport-golf-club-hosel-in-the-shaft": [
      { hoselDiameter: 0.008 },
      "over the edge of a face of hosel",
    ],
    "sport-golf-club-all-grip": [
      { gripLength: 0.9 },
      "into hosel",
    ],
    "sport-golf-driver-face-through-its-back": [
      { kind: "driver", length: 45.5 * INCH, loft: 60 },
      "The face leans back over its own head.",
    ],
  }),
  "sport-golf-tee": {
    create: () => AutoMovieArchetypeGolfTee.create({ location: { file: "src/executable/cases/strikingCases.ts", line: 139, column: 19 },  ...SPORT_INPUTS.golfTee, height: 0.0214 }, 7),
    promises: [
      {
        name: "the tee rests on the turf",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-12,
      },
      {
        name: "the ball's seat is at the chosen height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "seat" },
          along: "y",
        },
        equals: 0.0214,
        within: 1e-12,
      },
    ],
  },
  "sport-golf-tee-tall": {
    create: () => tallTee(),
    promises: [
      ...placedAt("seat", { x: 0, y: 0.03, z: 0 }),
      partReaches("spike", "y", "min", -0.04),
      partReaches("spike", "y", "max", 0),
      partReaches("tee", "y", "max", 0.03),
      partReaches("lip", "y", "max", 0.031),
      partReaches("lip", "x", "max", 0.007),
      {
        name: "the seat is as wide as stated",
        read: { type: "size", site: "seat", of: "width" },
        equals: 0.008,
        within: 1e-12,
      },
    ],
  },
  ...faultyCases(tallTee, {
    "sport-golf-tee-all-flare": [
      { height: 0.007 },
      "Value outside The tee neck must stand above the ground.",
    ],
    "sport-golf-tee-lip-over-the-seat": [
      { seat: 0.0068 },
      "The lip rises from round the seat.",
    ],
    "sport-golf-tee-stem-wider-than-its-cup": [
      { stem: 0.0075 },
      "The tee flares to its cup.",
    ],
  }),
  "weapon-sword-longsword": {
    create: () =>
      AutoMovieArchetypeSword.create(
        {
          location: {
            file: "src/executable/cases/strikingCases.ts",
            line: 185,
            column: 7,
          },
          ...BLADE_PROP_INPUTS.sword.longsword,
        },
        2,
      ),
    promises: [
      {
        name: "the point stands a blade length above the guard at the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "tip" },
        },
        equals: { read: { type: "dimension", id: "bladeLength" } },
        within: 1e-9,
      },
      {
        name: "the true edge faces +Z",
        read: { type: "angle", from: { site: "edge", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "weapon-sword-of-an-author": {
    create: () => ownSword(),
    promises: [
      MASS_PROMISE,
      partReaches("guard", "z", "max", 0.06),
      partReaches("guard", "x", "max", 0.01),
      partReaches("guard", "y", "min", -0.01),
      partReaches("grip", "y", "min", -0.145),
      partReaches("pommel", "y", "min", -0.16),
      partReaches("pommel", "x", "max", 0.02),
      partReaches("bow", "z", "max", 0.058),
      partReaches("blade", "x", "max", 0.004),
      facingPromise("edge", "z", 0),
      {
        name: "the point lies back by the curve",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "tip" },
          along: "z",
        },
        equals: -0.05,
        within: 1e-9,
      },
    ],
  },
  "weapon-sword-with-a-cup": {
    create: () =>
      ownSword({ guardForm: "cup", guard: 0.1, guardHeight: 0.002, cupDepth: 0.05, bow: null }),
    promises: [
      MASS_PROMISE,
      partReaches("guard", "y", "min", -0.05),
      partReaches("guard", "y", "max", 0),
      partReaches("guard", "x", "max", 0.05),
      partReaches("grip", "y", "max", -0.002),
    ],
  },
  "weapon-sword-hilt-without-a-grip": {
    create: () => ownSword({}, { hiltLength: 0.02 }),
    faults: "The hilt is longer than its guard and pommel.",
  },
  "weapon-sword-thicker-than-wide": {
    create: () => ownSword({}, { bladeWidth: 0.006 }),
    faults: "A blade is at least as wide as it is thick.",
  },
  "weapon-sword-shorter-than-its-bend": {
    create: () => ownSword({}, { bladeLength: 0.04 }),
    faults: "The point lies farther from the guard than the blade bends.",
  },
  "stage-blade-sabre-of-an-author": {
    create: () => paddedSabre(),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      partReaches("guard", "y", "min", 0.11),
      partReaches("guard", "x", "max", 0.06),
      partReaches("guardBow", "z", "max", 0.06),
      partReaches("shaft", "z", "max", 0.02),
      partReaches("shaft", "x", "max", 0.01),
      partReaches("endCap", "y", "max", 1),
      facingPromise("edge", "z", 0),
      {
        name: "the striking part is as long as the author leaves it",
        read: { type: "size", site: "edge", of: "length" },
        equals: 0.7,
        within: 1e-9,
      },
    ],
  },
  "stage-blade-longsword": {
    create: () =>
      AutoMovieArchetypeStageBladeProp.create({
        location: { file: FILE, line: 150, column: 7 },
        kind: "longsword",
        length: AutoMovieArchetypeStageBladeProp.LENGTHS.longsword,
        mass: 0.7,
      }),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      {
        name: "the crossguard lies in the plane of the blade's edges",
        read: { type: "extent", parts: ["guard"], along: "z" },
        equals: { read: { type: "dimension", id: "guardWidth" } },
        within: 1e-9,
      },
      {
        name: "the blade is wide between its edges",
        read: { type: "extent", parts: ["shaft"], along: "z" },
        equals: { read: { type: "dimension", id: "bladeWidth" } },
        within: 1e-9,
      },
      {
        name: "the blade is thin across its flats",
        read: { type: "extent", parts: ["shaft"], along: "x" },
        equals: { read: { type: "dimension", id: "bladeThickness" } },
        within: 1e-9,
      },
      facingPromise("edge", "z", 0),
    ],
  },
  ...faultyCases(paddedSabre, {
    "stage-blade-bow-in-its-handle": [
      { bowReach: 0.015 },
      "The knuckle bow stands off the handle.",
    ],
    "stage-blade-edge-under-its-guard": [
      { edgeStart: 0.1 },
      "The striking part begins above the guard.",
    ],
    "stage-blade-thicker-than-wide": [
      { bladeThickness: 0.05 },
      "A blade is at least as wide as it is thick.",
    ],
    "stage-blade-sabre-with-a-binding": [
      { bindingWidth: 0.03 },
      OTHER_KIND_REASON,
    ],
  }),
  "stage-weapon-halberd": {
    create: () => padded({ kind: "halberd", axeReach: 0.3, hookReach: 0.12 }),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      partReaches("sideOrnament", "x", "max", 0.3),
      partReaches("hook", "x", "min", -0.12),
      ...placedAt("tip", { x: 0, y: 2, z: 0 }),
      ...placedAt("edge", { x: 0.3, z: 0 }),
      facingPromise("edge", "x", 0),
      ...placedAt("rear", { x: -0.12 }),
      facingPromise("rear", "x", 180),
    ],
  },
  "stage-weapon-broad-pole-blade": {
    create: () =>
      padded({
        kind: "longBlade",
        headLength: 0.5,
        headWidth: 0.2,
        shaftDiameter: 0.03,
        gripLower: 0.4,
        gripUpper: 1.2,
      }),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      partReaches("shaft", "y", "max", 1.5),
      partReaches("blade", "y", "max", 2),
      partReaches("blade", "x", "max", 0.1),
      ...placedAt("grip-lower", { y: 0.4 }),
      ...placedAt("grip-upper", { y: 1.2 }),
    ],
  },
  "stage-weapon-linked-swung-out-of-its-plane": {
    create: () => padded({ kind: "linked", height: 1 }),
    state: { link: [90], "link-end": [90] },
    promises: [
      // The lower link points along -X, and the upper one turns off it.
      partReaches("connector", "x", "min", -0.14),
      partReaches("ornament", "x", "center", -0.14),
      partReaches("ornament", "z", "center", 0.25),
    ],
  },
  ...faultyCases(padded, {
    "stage-weapon-mace-with-an-axe": [
      { kind: "mace", axeReach: 0.2 },
      OTHER_KIND_REASON,
    ],
    "stage-weapon-hold-on-its-head": [
      { kind: "pike", gripHeight: 1.6 },
      "The whole hand is on the shaft.",
    ],
    "stage-weapon-block-beside-its-shaft": [
      { kind: "offsetHammer", headOffset: 0.23 },
      "The block covers the shaft's end.",
    ],
    "stage-weapon-ball-on-its-shaft": [
      { kind: "linked", shaftLength: 1.6 },
      "Two links join the shaft and the ball.",
    ],
  }),
  "stage-carrier-for-a-broad-sword": {
    create: () =>
      swordCarrier({ bladeWidth: 0.09, bladeThickness: 0.04, wall: 0.01, gap: 0.005 }),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      partReaches("base", "z", "max", 0.06),
      partReaches("base", "x", "max", 0.035),
      facingPromise("seated", "y", 180),
      facingPromise("belt", "x", 180),
    ],
  },
  ...faultyCases(swordCarrier, {
    "stage-carrier-deeper-than-its-blade": [
      { length: 1 },
      "The seated sword's guard stays above the mouth.",
    ],
    "stage-carrier-narrower-than-its-blade": [
      { opening: 0.05 },
      "The blade goes into the channel.",
    ],
  }),
  "weapon-polearm-lance-held-behind-its-middle": {
    create: () => lance({ gripHeight: 0.9, gripLength: 0.14 }),
    promises: [
      MASS_PROMISE,
      {
        name: "the hand holds the lance where its author says",
        read: {
          type: "distance",
          from: { site: "butt" },
          to: { site: "grip" },
          along: "y",
        },
        equals: 0.9,
        within: 1e-9,
      },
      partReaches("head", "y", "max", 2.76),
    ],
  },
  "weapon-polearm-lance-specimen": {
    create: () =>
      lance({ model: "specimen", length: 3.2, mass: 2.9, headLength: 0.2 }),
    promises: [MASS_PROMISE, partReaches("head", "y", "max", 3.4)],
  },
  "weapon-polearm-boar-spear": {
    create: () => boarSpear(),
    promises: [
      MASS_PROMISE,
      partReaches("socket", "y", "min", 1.9),
      partReaches("socket", "y", "max", 2.06),
      partReaches("head", "y", "max", 2.32),
      partReaches("head", "z", "max", 0.045),
      partReaches("head", "x", "max", 0.006),
    ],
  },
  ...faultyCases(boarSpear, {
    "weapon-polearm-head-heavier-than-the-whole": [
      { headMass: 2.2 },
      "Value outside The head is lighter than the whole.",
    ],
    "weapon-polearm-blade-widest-in-its-socket": [
      { bladeWidest: 0.1 },
      "The blade is widest above its socket.",
    ],
    "weapon-polearm-spear-with-a-grip": [
      { gripHeight: 1 },
      OTHER_KIND_REASON,
    ],
  }),
  ...faultyCases(lance, {
    "weapon-polearm-lance-of-another-length": [
      { length: 3 },
      OTHER_KIND_REASON,
    ],
    "weapon-polearm-lance-held-past-its-butt": [
      { gripHeight: 0.05 },
      "The whole hand is on the shaft.",
    ],
  }),
  "weapon-polearm-spear": {
    create: () =>
      AutoMovieArchetypePolearm.create(
        {
          location: {
            file: "src/executable/cases/strikingCases.ts",
            line: 206,
            column: 7,
          },
          ...BLADE_PROP_INPUTS.polearm.spear,
        },
        1,
      ),
    promises: [
      {
        name: "the butt stands at the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "butt" },
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the whole polearm spans its shaft and head",
        read: { type: "extent", along: "y" },
        equals: {
          read: { type: "dimension", id: "length" },
          plus: { read: { type: "dimension", id: "headLength" } },
        },
        within: 1e-9,
      },
      {
        name: "the point tops the polearm at its shaft and head",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "tip" },
          along: "y",
        },
        equals: {
          read: { type: "dimension", id: "length" },
          plus: { read: { type: "dimension", id: "headLength" } },
        },
        within: 1e-9,
      },
    ],
  },
  "weapon-pell-in-the-ground": {
    create: () => pellOf({ footing: "ground", buried: 0.5 }),
    promises: [
      {
        name: "the ground holds as much of the post as its author let in",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: -0.5,
        within: 1e-9,
      },
      {
        name: "the target is as high as the post stands out",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "target" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" }, times: 0.5 },
        within: 1e-9,
      },
      MASS_PROMISE,
    ],
  },
  "weapon-pell-on-a-wide-stand": {
    create: () => pellOf({ footSpan: 1.1, footWidth: 0.12, braceHeight: 0.5 }),
    promises: [
      RESTING_PROMISE,
      {
        name: "two opposite feet span what their author measured",
        read: { type: "extent", along: "z" },
        equals: 1.1,
        within: 1e-9,
      },
      {
        name: "a foot is as wide as its author measured it",
        read: { type: "extent", along: "x", parts: ["footFront"] },
        equals: 0.12,
        within: 1e-9,
      },
      MASS_PROMISE,
    ],
  },
  ...faultyCases(pellOf, {
    "weapon-pell-braced-over-its-top": [
      { braceHeight: 1.82 },
      "The braces meet the post below its top.",
    ],
    "weapon-pell-with-feet-inside-the-post": [
      { footSpan: 0.2 },
      "Each foot reaches past the post and carries a brace.",
    ],
    "weapon-pell-in-the-ground-with-feet": [
      { footing: "ground", footSpan: 1 },
      OTHER_KIND_REASON,
    ],
  }),
  "weapon-pell": {
    create: () =>
      AutoMovieArchetypePell.create(
        {
          location: {
            file: "src/executable/cases/strikingCases.ts",
            line: 244,
            column: 7,
          },
          ...BLADE_PROP_INPUTS.pell,
        },
        1,
      ),
    promises: [
      {
        name: "the post stands on the ground at the origin",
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
        name: "the post stands its height tall",
        read: { type: "extent", along: "y" },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
      {
        name: "the top ends the post at its height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "top" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
      {
        name: "the target faces the striker along +Z",
        read: { type: "angle", from: { site: "target", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "weapon-practice-baton": {
    create: () =>
      AutoMovieArchetypePracticeBaton.create(
        {
          location: {
            file: "src/executable/cases/strikingCases.ts",
            line: 318,
            column: 7,
          },
          model: "mp24",
          mass: 0.55,
        },
        1,
      ),
    promises: [
      {
        name: "the baton stands on its butt at the origin",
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
        name: "the baton stands its length",
        read: { type: "extent", along: "y" },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
      {
        name: "the strike mark faces out along +Z",
        read: { type: "angle", from: { site: "face", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "weapon-practice-baton-short": {
    create: () => shortBaton(),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      partReaches("shaft", "y", "max", 0.5),
      partReaches("shaft", "z", "max", 0.014),
      ...placedAt("grip", { x: 0, y: 0.1, z: 0 }),
      ...placedAt("face", { x: 0, y: 0.41, z: 0.014 }),
    ],
  },
  "sport-baseball-bat-short": {
    create: () => shortBat(),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      partReaches("knob", "y", "max", 0.018),
      partReaches("handle", "y", "max", 0.26),
      partReaches("taper", "y", "max", 0.54),
      partReaches("barrel", "y", "max", 0.76),
      partReaches("barrel", "z", "max", 0.0285),
      ...placedAt("face", { x: 0, y: 0.63, z: 0.0285 }),
      ...placedAt("grip", { x: 0, y: 0.118, z: 0 }),
      ...placedAt("primaryGrip", { x: 0, y: 0.168, z: 0 }),
      ...placedAt("supportGrip", { x: 0, y: 0.068, z: 0 }),
    ],
  },
  ...faultyCases(shortBaton, {
    "weapon-practice-baton-strikes-hand": [
      { sweet: 0.36 },
      "The baton strikes above the hand.",
    ],
    "weapon-practice-baton-held-off-its-butt": [
      { hold: 0.04 },
      "The whole hand is on the baton.",
    ],
  }),
  ...faultyCases(shortBat, {
    "sport-baseball-bat-without-taper": [
      { handleLength: 0.56 },
      "The bat widens between its handle and its barrel.",
    ],
    "sport-baseball-bat-held-by-its-taper": [
      { hands: 0.25 },
      "Both hands are on the handle.",
    ],
    "sport-baseball-bat-strikes-at-its-tip": [
      { sweet: 0.04 },
      "The ball meets the full barrel.",
    ],
    "sport-baseball-bat-unweighed": [
      { mass: undefined },
      "Supply the required measurement from Weigh the author's bat.",
    ],
  }),
  "weapon-club-bat": {
    create: () =>
      AutoMovieArchetypeClub.create(
        {
          location: {
            file: "src/executable/cases/strikingCases.ts",
            line: 313,
            column: 7,
          },
          kind: "bat",
          ...SPORT_INPUTS.baseballBat,
        },
        1,
      ),
    promises: [
      {
        name: "the bat's sweet spot lies the published striking place below its tip, inside the 5 to 6 in (Nathan, Smith and Russell 2026)",
        read: {
          type: "distance",
          from: { site: "face" },
          to: { parts: null, align: { y: "max" } },
          along: "y",
        },
        equals: AutoMovieArchetypeClub.SWEET,
        within: 1e-9,
      },
      {
        name: "the strike face points out along +Z",
        read: { type: "angle", from: { site: "face", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "weapon-rack": {
    create: () =>
      AutoMovieArchetypeWeaponRack.create(
        {
          location: {
            file: "src/executable/cases/strikingCases.ts",
            line: 333,
            column: 7,
          },
          ...COSTUME_INPUTS.weaponRack,
        },
        1,
      ),
    promises: [
      {
        name: "the rack stands on the floor",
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
        name: "the rail tops the rack at its height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "max" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
      {
        name: "the six slots run in order along +X",
        read: {
          type: "distance",
          from: { site: "slot1" },
          to: { site: "slot6" },
          along: "x",
        },
        least: 0.1,
      },
      {
        name: "each slot faces up and each rail notch faces +Z",
        read: { type: "angle", from: { site: "slot1", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "rail1 stands over slot1",
        read: {
          type: "distance",
          from: { site: "slot1" },
          to: { site: "rail1" },
          along: "y",
        },
        least: 0.1,
      },
    ],
  },
  "sport-kendo-armour-men": {
    create: () => kendo("men"),
    promises: [
      MASS_PROMISE,
      ...placedAt("tsuki", { x: 0, z: 0.13 }),
      // Under the lowest bar, half of the bar's 5 mm below its axis.
      ...placedAt("throat", { x: 0, y: 0.0575 }),
      ...placedAt("liftLeft", { x: 0.12, y: 0.18 }),
      ...placedAt("liftRight", { x: -0.12, y: 0.18 }),
      // The lowest and the highest of the fourteen bars.
      partReaches("grille-0", "y", "center", 0.06),
      partReaches("grille-13", "y", "center", 0.18 - 0.12 / 14),
      partReaches("middleBar", "z", "max", 0.13),
      {
        name: "the men's shell is its width across",
        read: { type: "extent", parts: ["shell"], along: "x" },
        equals: { read: { type: "dimension", id: "width" } },
        within: 1e-9,
      },
      {
        name: "the men spans its own height",
        read: { type: "extent", along: "y" },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
      {
        name: "the men spans its own depth",
        read: { type: "extent", along: "z" },
        equals: { read: { type: "dimension", id: "depth" } },
        within: 1e-9,
      },
      {
        name: "the struck men site stands at the top of the shell",
        read: {
          type: "distance",
          from: { site: "men" },
          to: { parts: ["shell"], align: { y: "max" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "sport-kendo-armour-men-lifted": {
    create: () => kendo("men"),
    state: travelEndState({
      liftLeft: "travel",
      liftRight: "reverse",
      throat: "travel",
    }),
    promises: [
      travelPromise("liftLeft"),
      travelPromise("liftRight", "reverse"),
      travelPromise("throat"),
      // One flap lies level beside the shell, the other hangs straight down.
      partReaches("shoulderLeft", "x", "max", 0.12 + 0.2),
      partReaches("shoulderRight", "x", "min", -0.12),
      partReaches("shoulderRight", "y", "min", 0.18 - 0.2),
      facingPromise("tsuki", "z", 30),
    ],
  },
  "sport-kendo-armour-men-own-sizes": {
    create: () =>
      kendo("men", {
        width: 0.22,
        height: 0.38,
        depth: 0.25,
        padThickness: 0.015,
        crownHeight: 0.13,
        grilleHeight: 0.16,
        grilleBulge: 0.03,
        barDiameter: 0.006,
        throatWidth: 0.12,
        throatSwing: 20,
        shoulderLength: 0.28,
        shoulderDepth: 0.09,
        shoulderSpread: 20,
        shoulderSwing: 60,
        mass: 2.1,
        bars: 11,
        densities: { pad: 220, grille: 4500 },
      }),
    promises: [
      MASS_PROMISE,
      ...placedAt("men", { x: 0, y: 0.38, z: -0.015 }),
      // Under the lowest bar, at the rear of the 15 mm flap.
      ...placedAt("throat", { y: 0.087, z: 0.11 }),
      ...placedAt("tsuki", { z: 0.125 }),
      partReaches("shell", "z", "min", -0.125),
      partReaches("grille-10", "y", "center", 0.25 - 0.16 / 11),
      partReaches("throatFlap", "x", "max", 0.06),
    ],
  },
  ...faultyCases((change) => kendo("men", change), {
    "sport-kendo-armour-men-filled": [
      { padThickness: 0.121 },
      "The padding leaves room for the head's breadth.",
    ],
    "sport-kendo-armour-men-without-throat": [
      { crownHeight: 0.15, grilleHeight: 0.15 },
      "The throat flap hangs below the grille.",
    ],
    "sport-kendo-armour-men-flap-over-level": [
      { shoulderSwing: 56 },
      "A shoulder flap lifts until it is level.",
    ],
  }),
  "sport-kendo-armour-do": {
    create: () => kendo("do"),
    promises: [
      MASS_PROMISE,
      partReaches("plate", "z", "min", 0.06 - 0.45 * 0.36),
      partReaches("plate", "y", "max", -0.2 + 0.62 * 0.4),
      partReaches("chest", "y", "max", 0.2),
      ...placedAt("migiDo", { y: -0.2 + 0.31 * 0.4 }),
      ...placedAt("hidariDo", { y: -0.2 + 0.31 * 0.4 }),
      {
        name: "the breastplate is its width across",
        read: { type: "extent", along: "x" },
        equals: { read: { type: "dimension", id: "width" } },
        within: 1e-9,
      },
      {
        name: "the breastplate's face stands its depth before the wearer",
        read: {
          type: "distance",
          from: { site: "wear" },
          to: { parts: ["plate"], align: { z: "max" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "depth" } },
        within: 1e-9,
      },
      // The struck sides face forward and out to either side alike.
      {
        name: "the right side faces the way the left one does, mirrored",
        read: { type: "angle", from: { site: "migiDo", axis: "y" }, to: "z" },
        equals: {
          read: {
            type: "angle",
            from: { site: "hidariDo", axis: "y" },
            to: "z",
          },
        },
        within: 1e-6,
      },
      {
        name: "a struck side faces out to the flank",
        read: { type: "angle", from: { site: "hidariDo", axis: "y" }, to: "x" },
        least: 1,
        most: 89,
      },
      {
        name: "the two struck sides stand on either side of the middle",
        read: {
          type: "distance",
          from: { site: "migiDo" },
          to: { site: "hidariDo" },
          along: "x",
        },
        least: 0.18,
        most: 0.36,
      },
    ],
  },
  "sport-kendo-armour-do-own-sizes": {
    create: () =>
      kendo("do", {
        width: 0.4,
        height: 0.44,
        depth: 0.05,
        padThickness: 0.008,
        plateHeight: 0.24,
        wrap: 0.14,
        chestArc: 130,
        mass: 1.9,
        densities: { plate: 1190 },
      }),
    promises: [
      MASS_PROMISE,
      partReaches("plate", "x", "max", 0.2),
      partReaches("plate", "z", "min", -0.09),
      partReaches("plate", "y", "max", 0.02),
      partReaches("chest", "y", "max", 0.22),
      ...placedAt("migiDo", { y: -0.1 }),
    ],
  },
  ...faultyCases((change) => kendo("do", change), {
    "sport-kendo-armour-do-without-front": [
      { wrap: 0.019 },
      "The padding leaves room for the trunk's front.",
    ],
    "sport-kendo-armour-do-tall-plate": [
      { plateHeight: 0.41 },
      "The chest stands on the plate.",
    ],
  }),
  "sport-kendo-armour-kote": {
    create: () => kendo("kote"),
    promises: [
      MASS_PROMISE,
      ...placedAt("wear", { x: 0, y: 0.2, z: -0.035 }),
      ...placedAt("kote", { x: 0, y: 0.105, z: -0.055 }),
      ...placedAt("wrist", { y: 0.15, z: 0.05 }),
      partReaches("palm", "y", "min", 0.15),
      partReaches("mitten", "x", "max", 0.065),
      // A right hand's thumb lies toward the wearer's left.
      partReaches("thumb", "x", "min", 0.065 - 0.0275 * Math.cos((40 * Math.PI) / 180)),
      {
        name: "the kote runs its height from the cuff's end to the fingers",
        read: { type: "extent", along: "y" },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
      {
        name: "the struck wrist lies on the cuff",
        read: {
          type: "distance",
          from: { site: "kote" },
          to: { parts: ["cuff"], align: { y: "max" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" }, times: 0.15 },
        within: 1e-9,
      },
    ],
  },
  "sport-kendo-armour-kote-left-bent": {
    create: () =>
      kendo("kote", {
        hand: "left",
        width: 0.12,
        height: 0.32,
        depth: 0.09,
        padThickness: 0.012,
        cuffLength: 0.17,
        cuffDiameter: 0.105,
        wristBend: 20,
        wearReach: 0.06,
        strikeReach: 0.04,
        thumbDiameter: 0.05,
        thumbLength: 0.065,
        thumbGap: 80,
        thumbSpread: 30,
        mass: 0.3,
      }),
    state: travelEndState("wrist"),
    promises: [
      travelPromise("wrist"),
      ...placedAt("kote", { y: 0.13, z: -0.0525 }),
      // Turned about the palm's edge, the hand's back rises and leans over it.
      facingPromise("wear", "z", 20),
      {
        name: "the thumb lies on the other side of a left hand",
        read: {
          type: "distance",
          from: { parts: ["mitten"] },
          to: { parts: ["thumb"] },
          along: "x",
        },
        most: -0.05,
      },
    ],
  },
  ...faultyCases((change) => kendo("kote", change), {
    "sport-kendo-armour-kote-narrow-cuff": [
      { cuffDiameter: 0.029 },
      "The padding leaves room for the forearm.",
    ],
    "sport-kendo-armour-kote-long-cuff": [
      { cuffLength: 0.24 },
      "The mitten closes over the fingers above the thumb's opening.",
    ],
    "sport-kendo-armour-kote-strike-off-cuff": [
      { strikeReach: 0.16 },
      "The struck wrist lies on the cuff.",
    ],
    "sport-kendo-armour-kote-with-a-belt": [{ beltHeight: 0.05 }, OTHER_KIND_REASON],
  }),
  "sport-kendo-armour-tare": {
    create: () => kendo("tare"),
    promises: [
      MASS_PROMISE,
      {
        name: "each panel of the belt is a third of the tare's width",
        read: { type: "extent", parts: ["belt"], along: "x" },
        equals: { read: { type: "dimension", id: "width" }, times: 1 / 3 },
        within: 1e-9,
      },
      ...placedAt("wrapLeft", { x: 0.2 / 3, z: 0 }),
      ...placedAt("wrapRight", { x: -0.2 / 3, z: 0 }),
      partReaches("rearLeftFlap", "y", "max", -0.022),
      partReaches("rearLeftFlap", "y", "min", -0.022 - 0.176),
      {
        name: "the middle flap hangs its height from the belt's middle",
        read: {
          type: "distance",
          from: { parts: ["middleFlap"], align: { y: "min" } },
          to: { parts: ["belt"] },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
    ],
  },
  "sport-kendo-armour-tare-seated": {
    create: () =>
      kendo("tare", {
        width: 0.46,
        height: 0.24,
        depth: 0.024,
        padThickness: 0.012,
        beltHeight: 0.07,
        beltTurn: 30,
        beltBend: 40,
        flapWidth: 0.14,
        flapSwing: 80,
        rearFlapWidth: 0.12,
        rearFlapHeight: 0.18,
        mass: 0.7,
      }),
    state: travelEndState({
      wrapLeft: "reverse",
      wrapRight: "travel",
      hangLeft: "travel",
      hangMiddle: "travel",
    }),
    promises: [
      travelPromise("wrapLeft", "reverse"),
      travelPromise("wrapRight"),
      travelPromise("hangMiddle"),
      // The side that turned back to flat reaches half the belt's length.
      partReaches("beltLeft", "x", "max", 0.23),
      partReaches("beltLeft", "z", "min", 0),
      // The rear flap follows the front one that it pushes.
      {
        name: "the rear left flap swings with the front one",
        read: { type: "travel", joint: "hangRearLeft" },
        equals: 80,
        within: 1e-9,
      },
      {
        name: "the rear right flap hangs with the front one",
        read: { type: "travel", joint: "hangRearRight" },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  ...faultyCases((change) => kendo("tare", change), {
    "sport-kendo-armour-tare-wide-flaps": [
      { flapWidth: 0.134 },
      "The three front flaps hang side by side along the belt.",
    ],
    "sport-kendo-armour-tare-thick-pad": [
      { padThickness: 0.021 },
      "The padding leaves room for the abdomen behind the rear flaps.",
    ],
  }),
  "sport-ice-hockey-stick": {
    create: () => AutoMovieArchetypeIceHockeyStick.create({ location: { file: "src/executable/cases/strikingCases.ts", line: 419, column: 19 },  ...SPORT_INPUTS.iceHockey,  }, 3),
    promises: ICE_STICK_PROMISES,
  },
  "sport-ice-hockey-stick-right-upright": {
    create: () => uprightStick(),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      partReaches("shaft", "y", "max", 1.45),
      partReaches("shaft", "y", "min", 0.07),
      partReaches("shaft", "x", "center", 0),
      partReaches("blade", "x", "min", -0.29),
      partReaches("blade", "x", "max", 0),
      partReaches("blade", "z", "max", 0.006),
      ...placedAt("blade", { x: -0.145, y: 0.03, z: 0.006 }),
    ],
  },
  "sport-ice-hockey-stick-longer-than-the-rules": {
    create: () => uprightStick({ length: 1.7 }),
    promises: [RESTING_PROMISE, partReaches("shaft", "y", "max", 1.7)],
  },
  ...faultyCases(uprightStick, {
    "sport-ice-hockey-stick-leans-over-its-blade": [
      { lie: 80 },
      "Value outside A shaft stands on the blade's heel or leans away from the toe.",
    ],
  }),
};
