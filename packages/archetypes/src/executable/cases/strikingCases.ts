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
import { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";
import { AutoMovieArchetypeClub } from "../../models/weapons/AutoMovieArchetypeClub";
import { BLADE_PROP_INPUTS } from "./internal/BLADE_PROP_INPUTS";
import { AutoMovieArchetypePell } from "../../models/weapons/AutoMovieArchetypePell";
import { AutoMovieArchetypePolearm } from "../../models/weapons/AutoMovieArchetypePolearm";
import { AutoMovieArchetypeBaseballBat } from "../../models/sport/equipment/AutoMovieArchetypeBaseballBat";
import { AutoMovieArchetypePracticeBaton } from "../../models/weapons/AutoMovieArchetypePracticeBaton";
import { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";
import { AutoMovieArchetypeWeaponRack } from "../../models/weapons/AutoMovieArchetypeWeaponRack";
import { CRICKET_WICKET_SOURCE } from "../../internal/sport-implements/CRICKET_WICKET_SOURCE";
import { GOLF_CLUB_RANDA_SOURCE } from "../../internal/sport-implements/GOLF_CLUB_RANDA_SOURCE";
import { STICK_FIH_SOURCE } from "../../internal/sport-implements/STICK_FIH_SOURCE";
import { STICK_IIHF_SOURCE } from "../../internal/sport-implements/STICK_IIHF_SOURCE";
import { STICK_MCC_SOURCE } from "../../internal/sport-implements/STICK_MCC_SOURCE";
import type { IArchetypePromise } from "./IArchetypePromise";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { refusalCases } from "./internal/refusalCases";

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

const wicket = (changes: Partial<AutoMovieArchetypeCricketWicket.IParams>) =>
  AutoMovieArchetypeCricketWicket.create(
    {
      location: { file: FILE, line: 1, column: 1 },
      ...SPORT_INPUTS.cricketWicket,
      ...changes,
    },
    4,
  );

/** A youth's bat, narrower than the Laws allow. */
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
  ...refusalCases(youthBat, {
    "sport-cricket-bat-too-long": [
      { length: 0.97 },
      `Value outside ${STICK_MCC_SOURCE}`,
    ],
    "sport-cricket-bat-handle-too-long": [
      { head: 0.35 },
      "MCC Law 5, a handle at most 52% of the bat's length",
    ],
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
  ...refusalCases(wicket, {
    "sport-cricket-wicket-too-thick": [
      { diameter: 0.04 },
      `Value outside ${CRICKET_WICKET_SOURCE}`,
    ],
    "sport-cricket-wicket-too-low": [
      { height: 0.7 },
      "A selected option fixes this measurement.",
    ],
    "sport-cricket-wicket-bails-too-high": [
      { groove: 0.0002 },
      `${CRICKET_WICKET_SOURCE}, a bail at most 1.27 cm above the stumps`,
    ],
    "sport-cricket-wicket-spigot-too-thick": [
      { spigotDiameter: 0.014 },
      "The spigot lies in the stump's groove.",
    ],
    "sport-cricket-wicket-barrel-too-long": [
      { kind: "specimen", height: 0.7, width: 0.2, barrelLength: 0.06, longSpigot: 0.03, shortSpigot: 0.015 },
      "Each barrel hangs between two stumps.",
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
        name: "the butt ends at the joint, the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["butt"], align: { x: "max" } },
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
  ...refusalCases(shortCue, {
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
  ...refusalCases(hookedStick, {
    "sport-field-hockey-stick-too-broad": [
      { width: 0.052 },
      `Value outside ${STICK_FIH_SOURCE}`,
    ],
    "sport-field-hockey-stick-misses-ring": [
      { width: 0.05, ridge: 0.05, depth: 0.02 },
      `Value outside ${STICK_FIH_SOURCE}`,
    ],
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
  ...refusalCases(leftIron, {
    "sport-golf-club-too-long": [
      { length: 1.3 },
      `Value outside ${GOLF_CLUB_RANDA_SOURCE}, 2.1c: at least 18 in and at most 48 in long`,
    ],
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
      "The hosel takes the shaft.",
    ],
    "sport-golf-club-all-grip": [
      { gripLength: 0.9 },
      "The shaft shows between the hosel and the grip.",
    ],
    "sport-golf-driver-face-through-its-back": [
      { kind: "driver", length: 45.5 * INCH, loft: 60 },
      "The driver's face leans back over its own head.",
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
  ...refusalCases(tallTee, {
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
  "sport-stick-dispatch-ice-hockey": {
    create: () => AutoMovieArchetypeStick.create({ location: { file: "src/executable/cases/strikingCases.ts", line: 166, column: 19 },  ...SPORT_INPUTS.iceHockey, kind: "iceHockey" }, 3),
    promises: ICE_STICK_PROMISES,
  },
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
          to: { site: "point" },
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
          to: { site: "point" },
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
        read: { type: "angle", from: { site: "strike", axis: "y" }, to: "z" },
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
      ...placedAt("strike", { x: 0, y: 0.41, z: 0.014 }),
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
      ...placedAt("strike", { x: 0, y: 0.63, z: 0.0285 }),
      ...placedAt("grip", { x: 0, y: 0.118, z: 0 }),
      ...placedAt("primaryGrip", { x: 0, y: 0.168, z: 0 }),
      ...placedAt("supportGrip", { x: 0, y: 0.068, z: 0 }),
    ],
  },
  ...refusalCases(shortBaton, {
    "weapon-practice-baton-strikes-hand": [
      { sweet: 0.36 },
      "The baton strikes above the hand.",
    ],
    "weapon-practice-baton-held-off-its-butt": [
      { hold: 0.04 },
      "The whole hand is on the baton.",
    ],
  }),
  ...refusalCases(shortBat, {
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
          from: { site: "strike" },
          to: { parts: null, align: { y: "max" } },
          along: "y",
        },
        equals: AutoMovieArchetypeClub.SWEET,
        within: 1e-9,
      },
      {
        name: "the strike face points out along +Z",
        read: { type: "angle", from: { site: "strike", axis: "y" }, to: "z" },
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
    create: () => AutoMovieArchetypeKendoArmour.create({ location: { file: "src/executable/cases/strikingCases.ts", line: 385, column: 19 },  ...SPORT_INPUTS.men, kind: "men" }, 2),
    promises: [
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
  "sport-kendo-armour-do": {
    create: () => AutoMovieArchetypeKendoArmour.create({ location: { file: "src/executable/cases/strikingCases.ts", line: 488, column: 19 }, ...SPORT_INPUTS.do, kind: "do" }, 2),
    promises: [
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
      {
        name: "the two struck sides stand four fifths of the width apart",
        read: {
          type: "distance",
          from: { site: "migiDo" },
          to: { site: "hidariDo" },
          along: "x",
        },
        equals: { read: { type: "dimension", id: "width" }, times: 0.8 },
        within: 1e-9,
      },
    ],
  },
  "sport-kendo-armour-kote": {
    create: () => AutoMovieArchetypeKendoArmour.create({ location: { file: "src/executable/cases/strikingCases.ts", line: 521, column: 19 }, ...SPORT_INPUTS.kote, kind: "kote" }, 2),
    promises: [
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
        equals: { read: { type: "dimension", id: "height" }, times: 0.25 },
        within: 1e-9,
      },
    ],
  },
  "sport-kendo-armour-tare": {
    create: () => AutoMovieArchetypeKendoArmour.create({ location: { file: "src/executable/cases/strikingCases.ts", line: 545, column: 19 }, ...SPORT_INPUTS.tare, kind: "tare" }, 2),
    promises: [
      {
        name: "the belt is the tare's width across",
        read: { type: "extent", parts: ["belt"], along: "x" },
        equals: { read: { type: "dimension", id: "width" } },
        within: 1e-9,
      },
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
  ...refusalCases(uprightStick, {
    "sport-ice-hockey-stick-too-long": [
      { length: 1.7 },
      `Value outside ${STICK_IIHF_SOURCE}`,
    ],
    "sport-ice-hockey-stick-leans-over-its-blade": [
      { lie: 80 },
      "Value outside A shaft stands on the blade's heel or leans away from the toe.",
    ],
  }),
};
