import { AutoMovieArchetypeWindInstrument } from "../../templates/music/AutoMovieArchetypeWindInstrument";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { asPartCase } from "./internal/asPartCase";
import { facingPromise } from "./internal/facingPromise";
import { liesOn } from "./internal/liesOn";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { siteOnTop } from "./internal/siteOnTop";
import { travelEndState } from "./internal/travelEndState";

const {
  flute: F,
  saxophone: S,
  trumpet: T,
} = AutoMovieArchetypeWindInstrument.REFERENCE;
const { BUILD } = AutoMovieArchetypeWindInstrument;

type Kind = AutoMovieArchetypeWindInstrument.Kind;
type Changes = Partial<
  Record<Exclude<AutoMovieArchetypeWindInstrument.Dimension, "mass">, number>
>;

const instrument = (kind: Kind, changes: Changes = {}) => {
  const { mass: kg, ...sizes } = AutoMovieArchetypeWindInstrument.REFERENCE[kind];
  return asPartCase(
    "wind",
    AutoMovieArchetypeWindInstrument.part({
      kind,
      ...sizes,
      ...changes,
      kg,
    } as AutoMovieArchetypeWindInstrument.IPartParams),
  );
};

const fault = (
  kind: Kind,
  changes: Changes,
  reason: string,
): IArchetypeCase => ({
  create: () => instrument(kind, changes),
  faults: reason,
});

/** One key goes down onto its tone hole while the rest stay open. */
const closed = (
  kind: "flute" | "saxophone",
  key: AutoMovieArchetypeWindInstrument.Key,
  promises: readonly IArchetypePromise[],
): IArchetypeCase => ({
  create: () => instrument(kind),
  state: travelEndState(`${key}Hinge`),
  promises: [
    {
      name: `the ${key} closes its tone hole`,
      read: { type: "gap", from: [`${key}Pad`], to: [`${key}Hole`] },
      most: 1e-6,
    },
    ...promises,
  ],
});

/** A key left alone stands open. */
const open = (key: AutoMovieArchetypeWindInstrument.Key): IArchetypePromise => ({
  name: `the ${key} stands open`,
  read: { type: "gap", from: [`${key}Pad`], to: [`${key}Hole`] },
  least: 0.0001,
});

/** A saxophone's touch goes down and stays off the body. */
const touched = (
  key: AutoMovieArchetypeWindInstrument.Key,
  next: AutoMovieArchetypeWindInstrument.Key,
): IArchetypeCase => ({
  create: () => instrument("saxophone"),
  state: travelEndState(`${key}Hinge`),
  promises: [
    {
      name: `the ${key} goes down over the body`,
      read: { type: "gap", from: [`${key}Pad`], to: ["body"] },
      least: 0.001,
    },
    keysApart(key, next),
  ],
});

/** Neighbouring keys keep clear of each other. */
const keysApart = (left: string, right: string): IArchetypePromise => ({
  name: `${left} and ${right} are pressed one by one`,
  read: { type: "gap", from: [`${left}Pad`], to: [`${right}Pad`] },
  least: 0.005,
});

const BOW = (S.bodyDiameter + S.bellDiameter) / 4;
const BODY_FOOT = BOW + S.bodyDiameter / 2;

const { cap, button } = BUILD.trumpet.valve;
const CAP = cap.length * T.valveDiameter;
const VALVE_TOP = 2 * CAP + T.valveHeight + button.height * T.valveDiameter;

/** Over the saxophone's foot, where its neck runs level. */
const NECK_TOP =
  BODY_FOOT + S.bodyLength + BUILD.saxophone.neck.bend * S.neckLength;

/** One piston goes down while its neighbour stays up. */
const pressed = (
  valve: "valve1" | "valve2" | "valve3",
  still: "valve1" | "valve2" | "valve3",
): IArchetypeCase => ({
  create: () => instrument("trumpet"),
  state: travelEndState(valve),
  promises: [
    partReaches(`${valve}Button`, "y", "max", VALVE_TOP),
    liesOn(`${valve}Button`, `${valve}TopCap`),
    liesOn(`${valve}Piston`, `${valve}BottomCap`),
    partReaches(`${still}Button`, "y", "max", VALVE_TOP + T.valveTravel),
  ],
});

/** What a player needs of the wind instruments. */
export const windInstrumentCases: Readonly<Record<string, IArchetypeCase>> = {
  "windInstrument-flute": {
    create: () => instrument("flute"),
    promises: [
      RESTING_PROMISE,
      facingPromise("embouchure", "y", 0),
      facingPromise("leftKeyRow", "y", 0),
      facingPromise("rightKeyRow", "y", 0),
      open("leftKey1"),
      open("rightKey3"),
      {
        name: "the far edge of an open key stands its travel over the rim it closes on",
        read: {
          type: "distance",
          from: { parts: ["leftKey1Hole"], align: { y: "max" } },
          to: { site: "leftKey1", offset: { y: -BUILD.flute.pad.thickness * F.diameter, z: F.keyDiameter / 2 } },
          along: "y",
        },
        equals: F.keyTravel,
        within: 1e-6,
      },
      siteOnTop("embouchure", "lipPlate"),
      partReaches("tube", "x", "min", -F.length / 2),
      partReaches("tube", "x", "max", F.length / 2),
      keysApart("leftKey1", "leftKey2"),
      keysApart("rightKey2", "rightKey3"),
    ],
  },
  "windInstrument-flute-left-index": closed("flute", "leftKey1", [
    facingPromise("leftKey1", "y", 0),
    facingPromise("leftKeyRow", "y", 0),
    open("leftKey2"),
  ]),
  "windInstrument-flute-right-ring": closed("flute", "rightKey3", [
    facingPromise("rightKey3", "y", 0),
    open("rightKey2"),
  ]),
  "windInstrument-flute-little-finger": {
    create: () => instrument("flute"),
    state: travelEndState("rightLittleKey1Hinge"),
    promises: [
      facingPromise("rightLittleKey1", "y", 0),
      open("rightKey3"),
      keysApart("rightLittleKey1", "rightLittleKey2"),
      keysApart("rightKey1", "rightTrillKey1"),
      keysApart("leftKey3", "leftLittleKey1"),
    ],
  },
  "windInstrument-flute-left-thumb": closed("flute", "leftThumbKey", [
    facingPromise("leftThumbKey", "z", 180),
    open("leftKey1"),
  ]),
  "windInstrument-saxophone-left-thumb": touched("leftThumbKey", "leftPalmKey1"),
  "windInstrument-saxophone-left-palm": touched("leftPalmKey1", "leftPalmKey2"),
  "windInstrument-saxophone-right-side": touched("rightSideKey1", "rightSideKey2"),
  "windInstrument-saxophone-left-little": touched("leftLittleKey1", "leftLittleKey2"),
  "windInstrument-saxophone-right-little": touched("rightLittleKey1", "rightLittleKey2"),
  "windInstrument-saxophone-left-index": closed("saxophone", "leftKey1", [open("leftKey2")]),
  "windInstrument-saxophone-right-ring": closed("saxophone", "rightKey3", [open("rightKey2")]),
  "windInstrument-flute-keys-gape": fault(
    "flute",
    { keyTravel: 0.012 },
    "An open key still lies under the finger.",
  ),
  "windInstrument-saxophone": {
    create: () => instrument("saxophone"),
    promises: [
      RESTING_PROMISE,
      facingPromise("mouthpiece", "z", 180),
      facingPromise("neckStrapRing", "z", 180),
      facingPromise("leftKeys", "z", 0),
      facingPromise("rightKeys", "z", 0),
      facingPromise("bell", "y", 0),
      ...placedAt("bell", { x: 0, y: BODY_FOOT + S.bellLength, z: 2 * BOW }),
      ...placedAt("mouthpiece", {
        x: 0,
        y: NECK_TOP,
        z: -(1 + BUILD.saxophone.mouthpiece.length) * S.neckLength,
      }),
      keysApart("leftKey1", "leftKey2"),
      keysApart("rightKey2", "rightKey3"),
      {
        name: "the lowest key lies above the bell's rim",
        read: {
          type: "distance",
          from: { parts: ["bell"], align: { y: "max" } },
          to: { parts: ["rightKey3Pad"], align: { y: "min" } },
          along: "y",
        },
        least: 0.01,
      },
    ],
  },
  "windInstrument-trumpet": {
    create: () => instrument("trumpet"),
    promises: [
      RESTING_PROMISE,
      facingPromise("mouthpiece", "z", 180),
      facingPromise("leftGrip", "x", 0),
      facingPromise("rightGrip", "y", 0),
      ...placedAt("mouthpiece", {
        x: -(T.valveDiameter + T.tubeDiameter) / 2,
        z: -T.length / 2,
      }),
      partReaches("bell", "z", "max", T.length / 2),
      partReaches("valve2Button", "y", "max", VALVE_TOP + T.valveTravel),
      {
        name: "the tuning slide runs clear of the bell",
        read: { type: "gap", from: ["tuningSlide"], to: ["bell"] },
        least: 0.003,
      },
    ],
  },
  "windInstrument-trumpet-drawn-slide": {
    create: () => instrument("trumpet"),
    state: travelEndState("tuningSlide"),
    promises: [
      {
        name: "the drawn slide still runs clear of the bell",
        read: { type: "gap", from: ["tuningSlide"], to: ["bell"] },
        least: 0.001,
      },
      {
        name: "its legs still reach into the lead pipe",
        read: { type: "gap", from: ["tuningLegUpper"], to: ["leadPipe"] },
        most: 0.001,
      },
    ],
  },
  "windInstrument-trumpet-first-valve": pressed("valve1", "valve2"),
  "windInstrument-trumpet-valve": pressed("valve2", "valve3"),
  "windInstrument-trumpet-third-valve": pressed("valve3", "valve1"),
  "windInstrument-flute-wide-keys": fault(
    "flute",
    { keyDiameter: 0.02 },
    "The tone hole under each key lies in the tube.",
  ),
  "windInstrument-flute-keys-overlap": fault(
    "flute",
    { length: 0.2 },
    "leftKey1",
  ),
  "windInstrument-saxophone-wide-neck": fault(
    "saxophone",
    { neckDiameter: 0.1 },
    "The wall is thick enough at the neck to root what stands on the body.",
  ),
  "windInstrument-saxophone-narrow-bell": fault(
    "saxophone",
    { bellDiameter: 0.08 },
    "The bow to the bell turns wider than the body's radius.",
  ),
  "windInstrument-saxophone-tall-bell": fault(
    "saxophone",
    { bellLength: 0.35 },
    "The keys lie above the bell.",
  ),
  "windInstrument-saxophone-keys-overlap": fault(
    "saxophone",
    { keyDiameter: 0.045 },
    "leftKey1",
  ),
  "windInstrument-saxophone-tight-neck": fault(
    "saxophone",
    { neckLength: 0.03 },
    "The neck bends wider than its own radius.",
  ),
  "windInstrument-valves-overlap": fault(
    "trumpet",
    { valveSpacing: 0.01 },
    "valve1TopCap enters",
  ),
  "windInstrument-trumpet-long-bell": fault(
    "trumpet",
    { bellLength: 0.23 },
    "The valves fit behind the bell.",
  ),
  "windInstrument-trumpet-deep-press": fault(
    "trumpet",
    { valveTravel: 0.05 },
    "A pressed piston stays guided in its casing.",
  ),
  "windInstrument-trumpet-short-valves": fault(
    "trumpet",
    { valveHeight: 0.05 },
    "The tubes meet the valves between their caps.",
  ),
  "windInstrument-trumpet-thick-tube": fault(
    "trumpet",
    { tubeDiameter: 0.02 },
    "The bell's rear bend stays ahead of the mouthpiece.",
  ),
  "windInstrument-trumpet-wide-bell": fault(
    "trumpet",
    { bellDiameter: 0.35 },
    "tuningSlide",
  ),
  "windInstrument-flute-of-its-author": {
    create: () => {
      const { mass: kg, ...sizes } = F;
      return asPartCase(
        "wind",
        AutoMovieArchetypeWindInstrument.part({
          kind: "flute",
          ...sizes,
          kg,
          build: {
            flute: {
              keys: { ...BUILD.flute.keys, leftKey1: 0.15 },
            },
          },
        }),
      );
    },
    promises: [
      RESTING_PROMISE,
      {
        name: "the first key stands where its author puts it",
        read: {
          type: "distance",
          from: { site: "leftKey2" },
          to: { site: "leftKey1" },
          along: "x",
        },
        equals: (0.15 - BUILD.flute.keys.leftKey2) * F.length,
        within: 1e-6,
      },
    ],
  },
  "windInstrument-saxophone-of-its-author": {
    create: () => {
      const { mass: kg, ...sizes } = S;
      return asPartCase(
        "wind",
        AutoMovieArchetypeWindInstrument.part({
          kind: "saxophone",
          ...sizes,
          kg,
          build: {
            saxophone: {
              mouthpiece: { ...BUILD.saxophone.mouthpiece, length: 0.7 },
            },
          },
        }),
      );
    },
    promises: [
      RESTING_PROMISE,
      ...placedAt("mouthpiece", {
        x: 0,
        y: NECK_TOP,
        z: -1.7 * S.neckLength,
      }),
    ],
  },
  "windInstrument-trumpet-of-its-author": {
    create: () => {
      const { mass: kg, ...sizes } = T;
      return asPartCase(
        "wind",
        AutoMovieArchetypeWindInstrument.part({
          kind: "trumpet",
          ...sizes,
          kg,
          build: { trumpet: { bend: 1.8 } },
        }),
      );
    },
    promises: [
      RESTING_PROMISE,
      {
        name: "the runs of the lead pipe lie two bends apart",
        read: { type: "extent", parts: ["leadPipe", "leadReturn"], along: "y" },
        equals: (2 * 1.8 + 1) * T.tubeDiameter,
        within: 1e-3,
      },
    ],
  },
  "windInstrument-bend-past-the-caps": {
    create: () => {
      const { mass: kg, ...sizes } = T;
      return asPartCase(
        "wind",
        AutoMovieArchetypeWindInstrument.part({
          kind: "trumpet",
          ...sizes,
          kg,
          build: { trumpet: { bend: 3.5 } },
        }),
      );
    },
    faults: "The tubes meet the valves between their caps.",
  },
  "windInstrument-keys-on-trumpet": fault(
    "trumpet",
    { keyDiameter: 0.017 },
    OTHER_KIND_REASON,
  ),
};
