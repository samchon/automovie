import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import * as equipmentModels from "../../internal/models/props/equipment/AutoMovieArchetypeClinicalMedical";
import { AutoMovieArchetypeClinicalMedical } from "../../templates/props/AutoMovieArchetypeClinicalMedical";
import type { IArchetypeCase } from "./IArchetypeCase";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { liesOn } from "./internal/liesOn";
import { pairedPartCases } from "./internal/pairedPartCases";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { padPromises } from "./internal/padPromises";
import { siteOnTop } from "./internal/siteOnTop";
import { travelEndState } from "./internal/travelEndState";

const {
  stethoscope: S,
  syringe: Y,
  needleCap: N,
  medicalThermometer: T,
  bandageRoll: B,
  stretcher: C,
} = AutoMovieArchetypeClinicalMedical.REFERENCE;

type Kind = AutoMovieArchetypeClinicalMedical.Kind;
type Changes = Partial<
  Record<AutoMovieArchetypeClinicalMedical.Dimension, number>
>;

const reference = {
  stethoscope: { kind: "stethoscope", ...S },
  syringe: { kind: "syringe", ...Y },
  needleCap: { kind: "needleCap", ...N },
  medicalThermometer: { kind: "medicalThermometer", ...T },
  bandageRoll: { kind: "bandageRoll", ...B },
  stretcher: { kind: "stretcher", ...C },
} satisfies { [K in Kind]: { kind: K } & Changes };

const equipment = (kind: Kind, changes: Changes = {}) =>
  equipmentModels.AutoMovieArchetypeClinicalMedical.create({ ...reference[kind], ...changes });

const fault = (
  kind: Kind,
  changes: Changes,
  reason: string,
): IArchetypeCase => ({
  create: () => equipment(kind, changes),
  faults: reason,
});

const BARREL_FRONT = Y.barrelLength / 2;
const BARREL_RADIUS = Y.barrelDiameter / 2;
const NEEDLE_TIP = BARREL_FRONT + 1.3 * BARREL_RADIUS + Y.needleLength;
const CAP_START = BARREL_FRONT + 0.4 * BARREL_RADIUS;

/** A second item of each kind, whose sizes differ each by its own share. */
const OTHER = {
  stethoscope: { chestDiameter: 0.035, chestThickness: 0.022, tubeDiameter: 0.009, stemLength: 0.6, armLength: 0.22, earSpread: 0.12, earDiameter: 0.012 },
  syringe: { barrelLength: 0.06, barrelDiameter: 0.0085, flangeDiameter: 0.02, needleLength: 0.013, needleDiameter: 0.0004, stroke: 0.045 },
  needleCap: { barrelDiameter: 0.0085, needleLength: 0.013, capLength: 0.02 },
  medicalThermometer: { length: 0.13, width: 0.02, thickness: 0.012, probeLength: 0.02, probeDiameter: 0.004, buttonSize: 0.009, travel: 0.001 },
  bandageRoll: { diameter: 0.045, coreDiameter: 0.01, width: 0.05, tailLength: 0.05, tailThickness: 0.0008 },
  stretcher: { length: 2, width: 0.58, poleDiameter: 0.032, handleLength: 0.15, thickness: 0.005, footHeight: 0.1 },
} as const satisfies Readonly<Record<Kind, Changes>>;

const POLE_HEIGHT = C.footHeight + C.poleDiameter / 2;
/** Middle of a grip from the stretcher's middle. */
const GRIP = C.length / 2 + 0.55 * C.handleLength;

/** What a clinician needs of the equipment. */
export const clinicalMedicalCases: Readonly<Record<string, IArchetypeCase>> = {
  ...pairedPartCases("clinicalMedical-syringe-rack", () => AutoMovieArchetypePart.assemble({
    base: "rack",
    uses: {
      rack: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        rail0: {
          frame: { xyz: [0, 0, 0], xyzw: [0, 0, Math.SQRT1_2, Math.SQRT1_2] },
          accepts: "support",
        },
        rail1: {
          frame: { xyz: [0, 0, 0.08], xyzw: [0, 0, Math.SQRT1_2, Math.SQRT1_2] },
          accepts: "support",
        },
      })),
    },
    joins: {},
    groups: [{
      index: "slot",
      count: { name: "syringes", value: 2, least: 1, reason: "Each rail holds a syringe." },
      each: {
        uses: {
          "pump{slot}": AutoMovieArchetypePart.use(AutoMovieArchetypeClinicalMedical.part({ kind: "syringe" })),
        },
        joins: {
          "carriage{slot}": AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("rack", "rail{slot}"), AutoMovieArchetypePart.ref("pump{slot}", "base"), [0, 0.1]),
        },
        controls: {
          "shift{slot}": { joint: "carriage{slot}" },
          "draw{slot}": AutoMovieArchetypePart.ref("pump{slot}", "plunger"),
        },
        ports: { "seat{slot}": AutoMovieArchetypePart.ref("pump{slot}", "base") },
        sites: {
          "pad{slot}": AutoMovieArchetypePart.ref("pump{slot}", "plungerPad"),
          "tip{slot}": AutoMovieArchetypePart.ref("pump{slot}", "needleTip"),
        },
      },
    }],
  }), {
    promises: [
      { name: "the rack carries two 11 g syringes", read: { type: "mass" }, equals: 0.022 },
      ...placedAt("pad0", { x: -0.015, y: -0.0422, z: 0 }),
      ...placedAt("tip0", { x: -0.015, y: 0.0704, z: 0 }),
      ...placedAt("pad1", { x: -0.015, y: -0.0422, z: 0.08 }),
      ...placedAt("tip1", { x: -0.015, y: 0.0704, z: 0.08 }),
    ],
  }),
  "clinicalMedical-stethoscope": {
    create: () => equipment("stethoscope"),
    promises: [
      RESTING_PROMISE,
      facingPromise("chestpiece", "y", 180),
      facingPromise("leftEarpiece", "z", 180),
      facingPromise("rightEarpiece", "z", 180),
      facingPromise("neckDrape", "y", 0),
      ...placedAt("chestpiece", { x: 0, y: 0, z: S.stemLength }),
      partReaches("chest", "y", "max", S.chestThickness),
      facingPromise("chestGrip", "y", 0),
      ...placedAt("chestGrip", { x: 0, z: S.stemLength }),
      {
        name: "the fingers hold the chestpiece above the patient's skin",
        read: {
          type: "distance",
          from: { site: "chestpiece" },
          to: { site: "chestGrip" },
          along: "y",
        },
        least: S.chestThickness / 2,
        most: S.chestThickness,
      },
      {
        name: "the ear tips stand their spread apart",
        read: {
          type: "distance",
          from: { site: "rightEarpiece" },
          to: { site: "leftEarpiece" },
          along: "x",
        },
        equals: S.earSpread,
        within: 1e-9,
      },
    ],
  },
  "clinicalMedical-syringe": {
    create: () => equipment("syringe"),
    promises: [
      RESTING_PROMISE,
      facingPromise("needleTip", "x", 0),
      ...placedAt("needleTip", { x: NEEDLE_TIP, z: 0 }),
      partReaches("seal", "x", "max", BARREL_FRONT),
      facingPromise("capSeat", "x", 0),
      ...placedAt("capSeat", { x: CAP_START, z: 0 }),
      {
        name: "nothing stands before the needle",
        read: {
          type: "crossings",
          from: { site: "needleTip", offset: { y: 0.0005 } },
          to: { site: "needleTip", offset: { y: 0.1 } },
        },
        equals: 0,
      },
      {
        name: "a thumb finds the rest behind the flange",
        read: { type: "gap", from: ["thumbRest"], to: ["flange"] },
        least: 0.002,
      },
    ],
  },
  "clinicalMedical-syringe-drawn": {
    create: () => equipment("syringe"),
    state: travelEndState("plunger"),
    promises: [
      partReaches("seal", "x", "max", BARREL_FRONT - Y.stroke),
      ...padPromises("plungerPad", "thumbRest", "x", "min"),
      {
        name: "the drawn seal stays in the barrel",
        read: {
          type: "distance",
          from: { parts: ["barrel"], align: { x: "min" } },
          to: { parts: ["seal"], align: { x: "min" } },
          along: "x",
        },
        least: 0.005,
      },
    ],
  },
  "clinicalMedical-needle-cap": {
    create: () => equipment("needleCap"),
    promises: [
      RESTING_PROMISE,
      facingPromise("grip", "y", 0),
      facingPromise("seat", "x", 0),
      ...placedAt("seat", { x: -N.capLength / 2 }),
      {
        name: "the cap is open over the whole needle",
        read: {
          type: "crossings",
          from: { site: "seat", offset: { y: -0.01 } },
          to: { site: "seat", offset: { y: NEEDLE_TIP - CAP_START } },
        },
        equals: 0,
      },
      {
        name: "the cap is closed before the needle's point",
        read: {
          type: "crossings",
          from: { site: "seat" },
          to: { site: "seat", offset: { y: 2 * N.capLength } },
        },
        least: 1,
      },
    ],
  },
  "clinicalMedical-thermometer": {
    create: () => equipment("medicalThermometer"),
    promises: [
      RESTING_PROMISE,
      facingPromise("probeTip", "x", 0),
      facingPromise("face", "y", 0),
      facingPromise("grip", "y", 0),
      ...placedAt("probeTip", { x: T.length / 2 + T.probeLength }),
      siteOnTop("face", "screen"),
      partReaches("key", "y", "max", T.thickness + 1.5 * T.travel),
      {
        name: "the key slides clear of its hole",
        read: { type: "gap", from: ["key"], to: ["cover"] },
        least: 0.0002,
      },
    ],
  },
  "clinicalMedical-thermometer-pressed": {
    create: () => equipment("medicalThermometer"),
    state: travelEndState("button"),
    promises: [
      partReaches("key", "y", "max", T.thickness + 0.5 * T.travel),
      ...padPromises("buttonPad", "key", "y", "max"),
      liesOn("key", "body"),
    ],
  },
  "clinicalMedical-bandage": {
    create: () => equipment("bandageRoll"),
    promises: [
      RESTING_PROMISE,
      facingPromise("rollCore", "y", 0),
      facingPromise("tailEnd", "y", 0),
      liesOn("roll", "tail"),
      ...placedAt("tailEnd", { x: 0, z: B.tailLength - 0.15 * B.diameter }),
      partReaches("roll", "x", "max", B.width / 2),
    ],
  },
  "clinicalMedical-stretcher": {
    create: () => equipment("stretcher"),
    promises: [
      RESTING_PROMISE,
      facingPromise("top", "y", 0),
      facingPromise("leftHeadGrip", "y", 0),
      ...placedAt("top", {
        x: 0,
        y: C.footHeight + C.poleDiameter + C.thickness,
        z: 0,
      }),
      ...placedAt("leftHeadGrip", {
        x: C.width / 2,
        y: POLE_HEIGHT,
        z: -GRIP,
      }),
      ...placedAt("rightFootGrip", {
        x: -C.width / 2,
        y: POLE_HEIGHT,
        z: GRIP,
      }),
      liesOn("canvas", "leftPole"),
      {
        name: "a hand holds a grip without the canvas",
        read: { type: "gap", from: ["leftHeadHandleGrip"], to: ["canvas"] },
        least: 0.02,
      },
    ],
  },
  "clinicalMedical-stethoscope-other": {
    create: () => equipment("stethoscope", OTHER.stethoscope),
    promises: [
      RESTING_PROMISE,
      ...placedAt("chestpiece", { x: 0, y: 0, z: OTHER.stethoscope.stemLength }),
      ...placedAt("chestGrip", { x: 0, y: 0.0132, z: 0.6 }),
      ...placedAt("tubeRoot", { x: 0, y: 0.0045, z: 0 }),
      ...placedAt("neckDrape", { x: 0, y: 0.0045, z: 0.2825 }),
      ...placedAt("leftEarpiece", { x: 0.06, y: 0.006, z: -0.226 }),
      ...placedAt("rightEarpiece", { x: -0.06, y: 0.006, z: -0.226 }),
      partReaches("chest", "y", "max", OTHER.stethoscope.chestThickness),
    ],
  },
  "clinicalMedical-syringe-other": {
    create: () => equipment("syringe", OTHER.syringe),
    state: travelEndState("plunger"),
    promises: [
      RESTING_PROMISE,
      ...placedAt("flange", { x: -0.0306375, y: 0.01, z: 0 }),
      ...placedAt("needleTip", { x: 0.048525, y: 0.01, z: 0 }),
      ...placedAt("capSeat", { x: 0.0317, y: 0.01, z: 0 }),
      ...placedAt("plungerPad", { x: -0.078825, y: 0.01, z: 0 }),
      ...padPromises("plungerPad", "thumbRest", "x", "min"),
      partReaches(
        "seal",
        "x",
        "max",
        OTHER.syringe.barrelLength / 2 - OTHER.syringe.stroke,
      ),
    ],
  },
  "clinicalMedical-needle-cap-other": {
    create: () => equipment("needleCap", OTHER.needleCap),
    promises: [
      RESTING_PROMISE,
      ...placedAt("seat", { x: -OTHER.needleCap.capLength / 2, y: 0.0019125, z: 0 }),
    ],
  },
  "clinicalMedical-thermometer-other": {
    create: () => equipment("medicalThermometer", OTHER.medicalThermometer),
    state: travelEndState("button"),
    promises: [
      RESTING_PROMISE,
      ...placedAt("probeTip", {
        x: OTHER.medicalThermometer.length / 2 + OTHER.medicalThermometer.probeLength,
        y: 0.00504,
        z: 0,
      }),
      ...placedAt("buttonPad", { x: -0.0325, y: 0.0125, z: 0 }),
      ...placedAt("face", { x: 0.013, y: 0.0102, z: 0 }),
      ...padPromises("buttonPad", "key", "y", "max"),
      siteOnTop("face", "screen"),
      liesOn("key", "body"),
    ],
  },
  "clinicalMedical-bandage-other": {
    create: () => equipment("bandageRoll", OTHER.bandageRoll),
    promises: [
      RESTING_PROMISE,
      liesOn("roll", "tail"),
      partReaches("roll", "x", "max", OTHER.bandageRoll.width / 2),
    ],
  },
  // A roll of 22.5 mm on a core of 5 mm has half its cross section left at 16.3 mm.
  "clinicalMedical-bandage-half-unwound": {
    create: () => equipment("bandageRoll", OTHER.bandageRoll),
    state: { unwound: 0.5 },
    promises: [
      {
        name: "the thinner roll still lies on the tail",
        read: { type: "distance", from: { at: {} }, to: { site: "rollCore" }, along: "y" },
        equals: 0.0008 + Math.sqrt((0.0225 * 0.0225 + 0.005 * 0.005) / 2),
        within: 1e-5,
      },
    ],
  },
  "clinicalMedical-bandage-last-turn": {
    create: () => equipment("bandageRoll", OTHER.bandageRoll),
    state: { unwound: 1 },
    promises: [
      ...placedAt("rollCore", { y: 0.006675 }),
      ...placedAt("tailEnd", { y: 0.0004, z: 0.04325 }),
    ],
  },
  "clinicalMedical-bandage-built": {
    create: () => AutoMovieArchetypeClinicalMedical.part({
      kind: "bandageRoll", ...B, kg: B.mass, build: { under: 0.25 },
    }),
    promises: [
      ...placedAt("tailEnd", { z: 0.065 }),
      partReaches("tail", "z", "min", -0.015),
    ],
  },
  "clinicalMedical-stretcher-half-loaded": {
    create: () => equipment("stretcher", { sag: 0.04 }),
    state: { load: 0.5 },
    promises: [
      ...placedAt("top", { y: 0.101 }),
      ...placedAt("leftHeadGrip", { y: POLE_HEIGHT }),
      ...placedAt("rightFootGrip", { y: POLE_HEIGHT }),
    ],
  },
  "clinicalMedical-stretcher-other": {
    create: () => equipment("stretcher", OTHER.stretcher),
    promises: [
      RESTING_PROMISE,
      ...placedAt("top", {
        x: 0,
        y: OTHER.stretcher.footHeight + OTHER.stretcher.poleDiameter + OTHER.stretcher.thickness,
        z: 0,
      }),
      ...placedAt("leftHeadGrip", { x: 0.29, y: 0.116, z: -1.0825 }),
      ...placedAt("rightHeadGrip", { x: -0.29, y: 0.116, z: -1.0825 }),
      ...placedAt("leftFootGrip", { x: 0.29, y: 0.116, z: 1.0825 }),
      ...placedAt("rightFootGrip", { x: -0.29, y: 0.116, z: 1.0825 }),
      liesOn("canvas", "leftPole"),
    ],
  },
  "clinicalMedical-stethoscope-built": {
    create: () =>
      AutoMovieArchetypeClinicalMedical.part({
        kind: "stethoscope",
        ...S,
        kg: S.mass,
        build: { yoke: { width: 3, length: 2, bevel: 0.3, arms: 0.8 } },
      }),
    promises: [partReaches("yoke", "x", "max", 0.015)],
  },
  "clinicalMedical-syringe-built": {
    create: () =>
      AutoMovieArchetypeClinicalMedical.part({
        kind: "syringe",
        ...Y,
        kg: Y.mass,
        build: { hub: { width: 0.35, length: 0.75 }, marks: [0, 0.3] },
      }),
    promises: [
      ...placedAt("needleTip", {
        x: BARREL_FRONT + 1.8 * BARREL_RADIUS + Y.needleLength,
      }),
      partReaches("mark1", "x", "min", 0.3 * Y.barrelLength),
    ],
  },
  "clinicalMedical-needle-cap-built": {
    create: () =>
      AutoMovieArchetypeClinicalMedical.part({
        kind: "needleCap",
        ...N,
        kg: N.mass,
        build: { width: 0.55, bore: 0.42 },
      }),
    promises: [partReaches("wall", "z", "max", 0.55 * BARREL_RADIUS, 1e-4)],
  },
  "clinicalMedical-thermometer-built": {
    create: () =>
      AutoMovieArchetypeClinicalMedical.part({
        kind: "medicalThermometer",
        ...T,
        kg: T.mass,
        build: {
          key: -0.35,
          window: { along: 0.05, length: 0.4, width: 0.6, corner: 0.05 },
        },
      }),
    promises: [
      siteOnTop("face", "screen"),
      ...placedAt("buttonPad", { x: -0.35 * T.length }),
    ],
  },
  "clinicalMedical-stretcher-built": {
    create: () =>
      AutoMovieArchetypeClinicalMedical.part({
        kind: "stretcher",
        ...C,
        kg: C.mass,
        build: { spreaders: 0.4 },
      }),
    promises: [
      RESTING_PROMISE,
      partReaches("spreaderFoot", "z", "center", 0.4 * C.length),
    ],
  },
  "clinicalMedical-short-tube": fault(
    "stethoscope",
    { stemLength: 0.05 },
    "The tube reaches from the yoke to the chestpiece.",
  ),
  "clinicalMedical-narrow-ears": fault(
    "stethoscope",
    { earSpread: 0.01 },
    "The two ear tips stand apart.",
  ),
  "clinicalMedical-short-cap": fault(
    "needleCap",
    { capLength: 0.01 },
    "The cap covers the needle and its hub.",
  ),
  "clinicalMedical-long-stroke": fault(
    "syringe",
    { stroke: 0.069 },
    "The seal stays inside the barrel at full stroke.",
  ),
  "clinicalMedical-narrow-flange": fault(
    "syringe",
    { flangeDiameter: 0.015 },
    "The barrel lies on its flange and not in the floor.",
  ),
  "clinicalMedical-thick-needle": fault(
    "syringe",
    { needleDiameter: 0.006 },
    "The needle is thinner than its hub.",
  ),
  "clinicalMedical-deep-key": fault(
    "medicalThermometer",
    { travel: 0.0025 },
    "The risen key stays in the hole of the cover.",
  ),
  "clinicalMedical-wide-key": fault(
    "medicalThermometer",
    { buttonSize: 0.014 },
    "The key fits the case's cover.",
  ),
  "clinicalMedical-key-under-display": fault(
    "medicalThermometer",
    { length: 0.02 },
    "The key lies beside the display.",
  ),
  "clinicalMedical-short-probe": fault(
    "medicalThermometer",
    { probeLength: 0.008 },
    "The probe reaches beyond the nose.",
  ),
  "clinicalMedical-thick-probe": fault(
    "medicalThermometer",
    { probeDiameter: 0.007 },
    "The nose narrows to the probe.",
  ),
  "clinicalMedical-wide-core": fault(
    "bandageRoll",
    { coreDiameter: 0.065 },
    "The cloth winds round the core.",
  ),
  "clinicalMedical-short-tail": fault(
    "bandageRoll",
    { tailLength: 0.03 },
    "The tail reaches out from under the roll.",
  ),
  "clinicalMedical-narrow-stretcher": fault(
    "stretcher",
    { width: 0.03 },
    "The poles lie apart beside the canvas.",
  ),
  "clinicalMedical-thick-canvas": fault(
    "stretcher",
    { thickness: 0.02 },
    "The canvas is thinner than its poles.",
  ),
  "clinicalMedical-stroke-on-stretcher": fault(
    "stretcher",
    { stroke: 0.05 },
    OTHER_KIND_REASON,
  ),
};
