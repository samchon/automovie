import { CUE_TABLE_REFERENCE } from "../../internal/sport-implements/CUE_TABLE_REFERENCE";
import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
import { TABLE_TENNIS_TABLE_REFERENCE } from "../../internal/racquet-geometry/TABLE_TENNIS_TABLE_REFERENCE";
import { VOLLEYBALL_NET_CLASSES } from "../../internal/field-and-court/VOLLEYBALL_NET_CLASSES";
import { PADEL_COURT_REFERENCE } from "../../internal/sport-implements/PADEL_COURT_REFERENCE";
import { SQUASH_COURT_REFERENCE } from "../../internal/sport-implements/SQUASH_COURT_REFERENCE";
import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";
import { AutoMovieArchetypeBowlingLane } from "../../templates/sport/AutoMovieArchetypeBowlingLane";
import { AutoMovieArchetypeCueTable } from "../../templates/sport/AutoMovieArchetypeCueTable";
import { AutoMovieArchetypePadelCourt } from "../../templates/sport/AutoMovieArchetypePadelCourt";
import { AutoMovieArchetypeSquashCourt } from "../../templates/sport/AutoMovieArchetypeSquashCourt";
import { AutoMovieArchetypeTableTennisTable } from "../../templates/sport/AutoMovieArchetypeTableTennisTable";
import { AutoMovieArchetypeVolleyballNet } from "../../templates/sport/AutoMovieArchetypeVolleyballNet";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { liesOn } from "./internal/liesOn";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { faultyCases } from "./internal/faultyCases";
import { spanPromise } from "./internal/spanPromise";
import { asPartCase } from "./internal/asPartCase";

/** One inch, metres. */
const INCH: number = AutoMovieArchetypeUnits.INCH;

/** One foot, metres. */
const FOOT: number = 12 * INCH;

/**
 * Every pin spot of a triangle, by its row and its place to the bowler's left of
 * the lane's middle in spacings.
 */
const triangle = (headpin: number, spacing: number): IArchetypePromise[] =>
  [[0], [0.5, -0.5], [1, 0, -1], [1.5, 0.5, -0.5, -1.5]]
    .flatMap((row, behind) => row.map((left) => ({ behind, left })))
    .flatMap(({ behind, left }, index) =>
      placedAt(
        `pin${index + 1}`,
        {
          x: left * spacing,
          z: headpin + behind * spacing * (Math.sqrt(3) / 2),
        },
        1e-9,
      ),
    );

/** An author's own short lane for small pins, in round metric sizes. */
const bowlingLane = (
  changes: Partial<AutoMovieArchetypeBowlingLane.IPartParams> = {},
) =>
  AutoMovieArchetypeBowlingLane.part({
    massKg: 700,
    width: 1.05,
    spacing: 0.25,
    headpin: 12,
    pit: 0.8,
    approach: 3,
    foulLine: 0.04,
    gutter: 0.2,
    gutterDrop: 0.08,
    slab: 0.15,
    spot: 0.02,
    inlay: 0.001,
    ...changes,
  });

/** A pool table at the rules' other ends, with an author's own deep bags. */
const cueTable = (changes: Partial<AutoMovieArchetypeCueTable.IPartParams> = {}) =>
  AutoMovieArchetypeCueTable.part({
    massKg: 420,
    width: 1.272,
    length: 2.542,
    height: 0.78,
    nose: 0.64,
    ballDiameter: 0.0572,
    rail: 0.15,
    mouth: 0.117,
    sideMouth: 0.13,
    bedDepth: 0.06,
    pocket: 0.08,
    bagWall: 0.005,
    bagDepth: 0.2,
    ...changes,
  });

/** An author's own small table for children. */
const tableTennisTable = (
  changes: Partial<AutoMovieArchetypeTableTennisTable.IPartParams> = {},
) =>
  AutoMovieArchetypeTableTennisTable.part({
    massKg: 45,
    length: 1.8,
    width: 1,
    height: 0.64,
    net: 0.12,
    overhang: 0.1,
    netThickness: 0.003,
    netBand: 0.015,
    netMesh: 0.02,
    twine: 0.001,
    netDensity: 0.1,
    post: 0.006,
    clamp: 0.05,
    clampWidth: 0.03,
    clampThickness: 0.008,
    top: 0.018,
    leg: 0.04,
    inset: 0.15,
    ...changes,
  });

/** A court for one against one, with the fence at one height all round. */
const padelCourt = (
  changes: Partial<AutoMovieArchetypePadelCourt.IPartParams> = {},
) =>
  AutoMovieArchetypePadelCourt.part({
    massKg: 5000,
    width: 6,
    fence: 4,
    panel: 1.5,
    openingWidth: 1.2,
    openingHeight: 2,
    frame: 0.1,
    mesh: 0.1,
    netMesh: 0.06,
    ...changes,
  });

/** An author's own practice court with lower and thicker walls. */
const squashCourt = (
  changes: Partial<AutoMovieArchetypeSquashCourt.IPartParams> = {},
) =>
  AutoMovieArchetypeSquashCourt.part({
    massKg: 15000,
    length: 8,
    width: 5,
    front: 3.6,
    back: 1.8,
    tin: 0.43,
    tinDepth: 0.03,
    short: 4.5,
    thickness: 0.2,
    ...changes,
  });

/** The lanes, tables and courts the games are played on. */
export const courtCases: Readonly<Record<string, IArchetypeCase>> = {
  "court-bowling-lane": {
    create: () => asPartCase("case", AutoMovieArchetypeBowlingLane.part({ massKg: SPORT_INPUTS.bowlingLane.mass }), { seed: 3 }),
    promises: [
      {
        name: "the lane runs from the foul line to the pit at the USBC length",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["lane"], align: { z: "max" } },
          along: "z",
        },
        equals: 62 * FOOT + 10.1875 * INCH,
        within: 1e-9,
      },
      {
        name: "the approach runs 15 ft behind the foul line",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["approach", "foulLine"], align: { z: "min" } },
          along: "z",
        },
        equals: -15 * FOOT,
        within: 1e-9,
      },
      {
        name: "the headpin stands 60 ft out",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["pin1"] },
          along: "z",
        },
        equals: 60 * FOOT,
        within: 1e-9,
      },
      ...triangle(60 * FOOT, FOOT),
      MASS_PROMISE,
    ],
  },
  "court-bowling-lane-short": {
    create: () => bowlingLane(),
    promises: [
      ...triangle(12, 0.25),
      partReaches("lane", "z", "min", 0),
      partReaches("lane", "z", "max", 12.8),
      partReaches("lane", "x", "max", 0.525),
      partReaches("approach", "z", "min", -3),
      partReaches("approach", "z", "max", -0.04),
      partReaches("leftGutter", "x", "min", 0.525),
      partReaches("leftGutter", "x", "max", 0.725),
      partReaches("leftGutter", "y", "max", -0.08),
      partReaches("rightGutter", "x", "min", -0.725),
      partReaches("pin10", "y", "min", 0),
      partReaches("pin10", "y", "max", 0.001),
      ...placedAt("foulLine", { x: 0, y: 0, z: 0 }),
      MASS_PROMISE,
    ],
  },
  ...faultyCases(bowlingLane, {
    "court-bowling-pins-beyond-the-lane": [
      { spacing: 0.35 },
      "m off lane at rest",
    ],
    "court-bowling-spots-over-each-other": [{ spot: 0.14 }, "into pin"],
    "court-bowling-gutter-under-the-lane": [
      { gutterDrop: 0.2 },
      "over the edge of a face of lane",
    ],
  }),
  "court-cue-table": {
    create: () => asPartCase("case", AutoMovieArchetypeCueTable.part({ massKg: SPORT_INPUTS.cueTable.mass }), { seed: 3 }),
    promises: [
      {
        name: "the cabinet stands on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["cabinet"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the left rail lies against its stretch of the bed",
        read: {
          type: "distance",
          from: { parts: ["bed-side-1--1"], align: { x: "max" } },
          to: { parts: ["rail-left"], align: { x: "min" } },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the head rail lies against the bed",
        read: {
          type: "distance",
          from: { parts: ["bed-center"], align: { z: "min" } },
          to: { parts: ["rail-head"], align: { z: "max" } },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      liesOn("bed-center", "leftPocketBag"),
    ],
  },
  "court-cue-table-deep-bags": {
    create: () => cueTable(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      partReaches("cabinet", "x", "max", 0.786),
      partReaches("cabinet", "z", "min", -1.421),
      partReaches("cabinet", "y", "max", 0.72),
      partReaches("bed-center", "y", "max", 0.78),
      partReaches("rail-left", "y", "max", 0.78 + 0.64 * 0.0572),
      partReaches("rail-left", "z", "max", -0.065),
      partReaches("rail-left-foot", "z", "min", 0.065),
      partReaches("leftPocketBag", "x", "center", 0.636),
      partReaches("leftPocketBag", "y", "max", 0.72),
      partReaches("leftPocketBagFloor", "y", "min", 0.52),
      partReaches("footRightPocketBag", "x", "center", (0.117 / Math.SQRT2 - 1.272) / 2),
      partReaches("footRightPocketBag", "z", "center", (2.542 - 0.117 / Math.SQRT2) / 2),
      ...placedAt("leftPocket", { x: 0.636, y: 0.78, z: 0 }),
      {
        name: "a ball that falls into a bag clears its wall",
        read: { type: "extent", parts: ["leftPocketBag"], along: "x" },
        equals: CUE_TABLE_REFERENCE.bagDepth,
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(cueTable, {
    "court-cue-table-pocket-through-the-cabinet": [
      { pocket: 0.16 },
      "touch or cross",
    ],
    "court-cue-table-bag-too-narrow": [
      { pocket: 0.03 },
      "A ball falls into a pocket's bag.",
    ],
    "court-cue-table-bag-all-floor": [
      { bagDepth: 0.004 },
      "A bag is deeper than its floor is thick.",
    ],
    "court-cue-table-bag-in-the-floor": [
      { bagDepth: 0.75 },
      "out of cabinet",
    ],
  }),
  "court-table-tennis": {
    create: () => asPartCase("case", AutoMovieArchetypeTableTennisTable.part({ massKg: SPORT_INPUTS.tableTennisTable.mass }), { seed: 1 }),
    promises: [
      {
        name: "the playing surface stands the ITTF's 76 cm above the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "top" },
          along: "y",
        },
        equals: TABLE_TENNIS_TABLE_REFERENCE.height,
        within: 1e-9,
      },
      {
        name: "the net tops the surface's 15.25 cm",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "net" },
          along: "y",
        },
        equals: TABLE_TENNIS_TABLE_REFERENCE.height + TABLE_TENNIS_TABLE_REFERENCE.net,
        within: 1e-9,
      },
      {
        name: "the two end lines stand the ITTF's 2.74 m apart",
        read: {
          type: "distance",
          from: { site: "end" },
          to: { site: "far" },
        },
        equals: TABLE_TENNIS_TABLE_REFERENCE.length,
        within: 1e-9,
      },
      {
        name: "the playing surface is the ITTF's 1.525 m wide",
        read: { type: "size", site: "top", of: "width" },
        equals: TABLE_TENNIS_TABLE_REFERENCE.width,
        within: 1e-9,
      },
      partReaches("post-left", "x", "max", TABLE_TENNIS_TABLE_REFERENCE.width / 2 + TABLE_TENNIS_TABLE_REFERENCE.overhang),
      partReaches("post-right", "x", "min", -TABLE_TENNIS_TABLE_REFERENCE.width / 2 - TABLE_TENNIS_TABLE_REFERENCE.overhang),
      partReaches("post-left", "y", "max", TABLE_TENNIS_TABLE_REFERENCE.height + TABLE_TENNIS_TABLE_REFERENCE.net),
      liesOn("top", "clamp-left"),
      liesOn("top", "clamp-right"),
      RESTING_PROMISE,
    ],
  },
  "court-table-tennis-small": {
    create: () => tableTennisTable(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      ...placedAt("top", { x: 0, y: 0.64, z: 0 }),
      ...placedAt("net", { x: 0, y: 0.76, z: 0 }),
      ...placedAt("end", { y: 0.64, z: -0.9 }),
      ...placedAt("far", { y: 0.64, z: 0.9 }),
      partReaches("post-left", "x", "max", 0.6),
      partReaches("post-right", "x", "min", -0.6),
      partReaches("clamp-left", "x", "min", 0.45),
      partReaches("clamp-left", "x", "max", 0.588),
      partReaches("clamp-left", "y", "min", 0.614),
      partReaches("net", "x", "max", 0.588),
      partReaches("net", "y", "max", 0.745),
      partReaches("netBand", "y", "max", 0.76),
      partReaches("netBand", "x", "min", -0.588),
      partReaches("leg-left-far", "x", "center", 0.35),
      partReaches("leg-left-far", "z", "center", 0.75),
      partReaches("leg-right-near", "x", "center", -0.35),
      liesOn("net", "top"),
      liesOn("top", "leg-left-near"),
    ],
  },
  ...faultyCases(tableTennisTable, {
    "court-table-tennis-legs-outside-the-top": [
      { inset: 0.01 },
      "over the edge of a face of",
    ],
    "court-table-tennis-legs-through-each-other": [
      { inset: 0.49 },
      "leg-left-near enters",
    ],
    "court-table-tennis-clamps-on-the-legs": [
      { clamp: 0.15, clampWidth: 1.5 },
      "clamp-left enters",
    ],
    "court-table-tennis-posts-in-the-table": [
      { post: 0.06 },
      "post-left enters",
    ],
    "court-table-tennis-clamps-in-the-floor": [
      { clampThickness: 0.63 },
      "The clamps lie under the top and off the floor.",
    ],
    "court-table-tennis-band-deeper-than-the-net": [
      { netBand: 0.13 },
      "The net's band is part of its height.",
    ],
    "court-table-tennis-net-closed-by-its-strings": [
      { twine: 0.021 },
      "The net is open between its strings.",
    ],
  }),
  "court-volleyball-net": {
    create: () => asPartCase("case", AutoMovieArchetypeVolleyballNet.part({ massKg: SPORT_INPUTS.volleyballNet.mass, net: "men" }), { seed: 1 }),
    promises: [
      {
        name: "the men's net top stands the FIVB's 2.43 m above the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["net"], align: { y: "max" } },
          along: "y",
        },
        equals: VOLLEYBALL_NET_CLASSES.men.height,
        within: 1e-9,
      },
      {
        name: "the net spans the FIVB's 9.50 to 10 m",
        read: { type: "extent", parts: ["net"], along: "x" },
        least: 9.5,
        most: 10,
      },
      {
        name: "the left post grip spans its post height",
        read: { type: "size", site: "leftPost", of: "length" },
        equals: { read: { type: "dimension", id: "post" } },
        within: 1e-9,
      },
      {
        name: "the right post grip spans its post height",
        read: { type: "size", site: "rightPost", of: "length" },
        equals: { read: { type: "dimension", id: "post" } },
        within: 1e-9,
      },
    ],
  },
  "court-padel": {
    create: () => asPartCase("case", AutoMovieArchetypePadelCourt.part({ massKg: SPORT_INPUTS.padelCourt.mass }), { seed: 1 }),
    promises: [
      {
        name: "the play area is 20 m between the back walls' inner faces",
        read: {
          type: "distance",
          from: { parts: ["nearBackWall"], align: { z: "max" } },
          to: { parts: ["farBackWall"], align: { z: "min" } },
          along: "z",
        },
        equals: 20,
        within: 1e-12,
      },
      {
        name: "the play area is 10 m between the side walls' inner faces",
        read: {
          type: "distance",
          from: { parts: ["farRightLow"], align: { x: "max" } },
          to: { parts: ["nearLeftHigh"], align: { x: "min" } },
          along: "x",
        },
        equals: 10,
        within: 1e-12,
      },
      ...placedAt("net", { x: 0, y: PADEL_COURT_REFERENCE.net, z: 0 }),
      {
        name: "the net rises to the federation's 0.92 m at its posts",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["netBand"], align: { y: "max" } },
          along: "y",
        },
        equals: PADEL_COURT_REFERENCE.netEnd,
        within: 1e-12,
      },
      partReaches("leftNetPost", "x", "max", 5),
      partReaches("rightNetPost", "x", "min", -5),
      ...(["nearBackFence", "farLeftHighFence", "nearRightHighFence"] as const).flatMap(
        (fence) => [
          partReaches(fence, "y", "min", 3),
          partReaches(fence, "y", "max", 4),
        ],
      ),
      partReaches("nearLeftLowFence", "y", "min", 2),
      partReaches("nearLeftLowFence", "y", "max", 3),
      partReaches("farRightFence", "z", "min", 1),
      partReaches("farRightFence", "z", "max", 6),
      partReaches("leftLintelFence", "y", "min", PADEL_COURT_REFERENCE.openingHeight),
      partReaches("leftLintelFence", "x", "min", 5),
      RESTING_PROMISE,
      MASS_PROMISE,
    ],
  },
  "court-padel-single": {
    create: () => padelCourt(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      partReaches("nearLeftHigh", "x", "min", 3),
      partReaches("nearLeftHigh", "z", "min", -10),
      partReaches("nearLeftHigh", "z", "max", -8.5),
      partReaches("farRightLow", "x", "max", -3),
      partReaches("farRightLow", "z", "min", 7),
      partReaches("nearLeftFence", "z", "min", -7),
      partReaches("nearLeftFence", "z", "max", -0.6),
      partReaches("nearLeftFence", "y", "max", 4),
      partReaches("rightLintelFence", "y", "min", 2),
      partReaches("rightLintelFence", "x", "max", -3),
      partReaches("leftNetPost", "x", "max", 3),
      partReaches("farLeftOpeningPost", "z", "center", 0.6),
      ...placedAt("end", { x: 0, y: 0, z: -10 }),
      ...placedAt("far", { x: 0, y: 0, z: 10 }),
    ],
  },
  ...faultyCases(padelCourt, {
    "court-padel-band-deeper-than-the-net": [
      { netBand: 0.9 },
      "The net's band is part of its height.",
    ],
    "court-padel-net-lower-at-its-posts": [
      { netEnd: 0.8 },
      "The net sags to its middle.",
    ],
    "court-padel-net-over-its-posts": [
      { postHeight: 0.9 },
      "The posts hold the net's upper edge.",
    ],
    "court-padel-opening-into-the-walls": [
      { panel: 4.8 },
      "Expected a positive width.",
    ],
    "court-padel-fence-closed-by-its-wire": [
      { wire: 0.11 },
      "The fence is open between its wires.",
    ],
    "court-padel-net-closed-by-its-strings": [
      { twine: 0.07 },
      "The net is open between its strings.",
    ],
    "court-padel-fence-under-the-walls": [
      { endFence: 2.9 },
      "The fence at the ends rises above the high walls.",
    ],
    "court-padel-fence-under-the-low-walls": [
      { fence: 1.9 },
      "The fence along the sides rises above the low walls.",
    ],
    "court-padel-opening-over-the-fence": [
      { openingHeight: 4.1 },
      "The fence closes over the opening.",
    ],
    "court-padel-posts-in-one-another": [{ frame: 1.6 }, "into nearLeftHighPost"],
  }),
  "court-padel-thick-wire": {
    create: () => padelCourt({ wire: 0.02 }),
    // Two crossed wires of 20 mm are thicker than the glass.
    promises: [
      RESTING_PROMISE,
      partReaches("nearLeftFence", "x", "max", 3.04),
      partReaches("nearLeftOpeningPost", "x", "min", 3.04),
      partReaches("farRightCornerPost", "x", "max", -3.04),
    ],
  },
  "court-squash": {
    create: () => asPartCase("case", AutoMovieArchetypeSquashCourt.part({ massKg: SPORT_INPUTS.squashCourt.mass }), { seed: 1 }),
    promises: [
      {
        name: "the floor is 9.75 m between the walls' inner faces",
        read: {
          type: "distance",
          from: { parts: ["backWall"], align: { z: "max" } },
          to: { parts: ["frontWall"], align: { z: "min" } },
          along: "z",
        },
        equals: SQUASH_COURT_REFERENCE.length,
        within: 1e-12,
      },
      {
        name: "the floor is 6.4 m between the side walls' inner faces",
        read: {
          type: "distance",
          from: { parts: ["rightWall"], align: { x: "max" } },
          to: { parts: ["leftWall"], align: { x: "min" } },
          along: "x",
        },
        equals: SQUASH_COURT_REFERENCE.width,
        within: 1e-12,
      },
      {
        name: "the front wall's out line is 4.57 m high",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["frontWall"], align: { y: "max" } },
          along: "y",
        },
        equals: SQUASH_COURT_REFERENCE.front,
        within: 1e-12,
      },
      {
        name: "the tin tops 48 cm above the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["tin"], align: { y: "max" } },
          along: "y",
        },
        equals: SQUASH_COURT_REFERENCE.tin,
        within: 1e-12,
      },
      ...placedAt("t", { x: 0, y: 0, z: SQUASH_COURT_REFERENCE.length / 2 - SQUASH_COURT_REFERENCE.short }),
      RESTING_PROMISE,
    ],
  },
  "court-squash-practice": {
    create: () => squashCourt(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      partReaches("frontWall", "z", "min", 4),
      partReaches("backWall", "z", "max", -4),
      partReaches("leftWall", "x", "min", 2.5),
      partReaches("leftWall", "x", "max", 2.7),
      partReaches("rightWall", "x", "max", -2.5),
      partReaches("leftWall", "y", "max", 3.6),
      partReaches("backWall", "y", "max", 1.8),
      partReaches("tin", "z", "min", 3.97),
      spanPromise("x", "width", ["tin"]),
      ...placedAt("tin", { x: 0, y: 0.43, z: 3.97 }),
      ...placedAt("t", { x: 0, y: 0, z: -0.5 }),
      ...placedAt("face", { z: 4 }),
      ...placedAt("back", { z: -4 }),
    ],
  },
  ...faultyCases(squashCourt, {
    "court-squash-short-line-behind-the-court": [
      { short: 8.2 },
      "The short line lies on the floor.",
    ],
    "court-squash-tin-over-the-wall": [
      { tin: 3.7 },
      "over the edge of a face of frontWall",
    ],
  }),
};
