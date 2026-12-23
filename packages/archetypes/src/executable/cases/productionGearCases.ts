import { AutoMovieArchetypeProductionGear } from "../../models/props/instrument/AutoMovieArchetypeProductionGear";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { liesOn } from "./internal/liesOn";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { travelEndState } from "./internal/travelEndState";

const {
  clapperboard: C,
  boomPole: B,
  tripodCameraRig: R,
} = AutoMovieArchetypeProductionGear.REFERENCE;

type Kind = AutoMovieArchetypeProductionGear.Kind;
type Changes = Partial<
  Record<AutoMovieArchetypeProductionGear.Dimension, number>
>;

const gear = (kind: Kind, changes: Changes = {}) =>
  AutoMovieArchetypeProductionGear.create({
    location: { file: "src/executable/cases/productionGearCases.ts", line: 24, column: 3 },
    kind,
    ...AutoMovieArchetypeProductionGear.REFERENCE[kind],
    ...changes,
  });

const refusal = (
  kind: Kind,
  changes: Changes,
  reason: string,
): IArchetypeCase => ({
  create: () => gear(kind, changes),
  refused: reason,
});

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** The clap stick's grip stands this many degrees open about the hinge. */
const clapped = (degrees: number): IArchetypePromise[] => {
  const angle = radians(degrees);
  const reach = 0.85 * C.width;
  return placedAt("stickGrip", {
    x:
      -C.width / 2 +
      reach * Math.cos(angle) -
      C.stickHeight * Math.sin(angle),
    y:
      C.height +
      C.stickHeight +
      reach * Math.sin(angle) +
      C.stickHeight * Math.cos(angle),
  });
};

const POLE_END = B.outerLength / 2 + B.micDiameter + B.micLength;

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
const focused = (end: "travel" | "reverse"): IArchetypeCase => ({
  create: () => gear("tripodCameraRig"),
  state: travelEndState("focusRing", end),
  promises: [
    partReaches(
      "focusTab",
      "x",
      "center",
      (end === "travel" ? -1 : 1) *
        0.52 *
        R.lensDiameter *
        Math.sin(radians(R.focusTravel)),
      1e-6,
    ),
    facingPromise("focusGrip", "y", 180 - R.focusTravel),
  ],
});

/** What a crew needs of the slate, pole and camera rig. */
export const productionGearCases: Readonly<Record<string, IArchetypeCase>> = {
  "productionGear-clapperboard": {
    create: () => gear("clapperboard"),
    promises: [
      RESTING_PROMISE,
      facingPromise("slateGrip", "x", 180),
      facingPromise("stickGrip", "y", 0),
      partReaches("slate", "x", "max", C.width / 2),
      partReaches("clapStick", "y", "max", C.height + 2 * C.stickHeight),
      ...clapped(0),
      liesOn("clapStick", "lowerStick"),
    ],
  },
  "productionGear-clapperboard-open": {
    create: () => gear("clapperboard"),
    state: travelEndState("hinge"),
    promises: clapped(C.clapTravel),
  },
  "productionGear-boom-pole": {
    create: () => gear("boomPole"),
    promises: [
      RESTING_PROMISE,
      facingPromise("micCapsule", "x", 0),
      facingPromise("lowerGrip", "y", 0),
      partReaches("outerTube", "x", "min", -B.outerLength / 2),
      partReaches("capsule", "x", "max", POLE_END),
      {
        name: "a hand's width and more lies between the two grips",
        read: { type: "gap", from: ["lowerSleeve"], to: ["upperSleeve"] },
        least: 0.3,
      },
    ],
  },
  "productionGear-boom-pole-extended": {
    create: () => gear("boomPole"),
    state: travelEndState("extension"),
    promises: [
      partReaches("capsule", "x", "max", POLE_END + B.extension),
      {
        name: "the drawn tube still runs inside the outer one",
        read: {
          type: "distance",
          from: { parts: ["innerTube"], align: { x: "min" } },
          to: { parts: ["outerTube"], align: { x: "max" } },
          along: "x",
        },
        equals: B.innerLength - B.micDiameter - B.extension,
        within: 1e-9,
      },
    ],
  },
  "productionGear-rig": {
    create: () => gear("tripodCameraRig"),
    promises: [
      RESTING_PROMISE,
      facingPromise("viewfinder", "z", 180),
      facingPromise("focusRing", "z", 0),
      facingPromise("focusGrip", "y", 180),
      ...placedAt("focusGrip", {
        x: 0,
        y: R.headHeight + 2 * R.columnDiameter + R.cameraHeight / 2,
        z: R.cameraDepth / 2 + 0.475 * R.lensLength,
      }),
      partReaches("camera", "y", "min", R.headHeight + 2 * R.columnDiameter),
      partReaches("lensHood", "z", "max", R.cameraDepth / 2 + R.lensLength),
      TIPPED_CLEAR,
      {
        name: "the ring turns clear of the lens in it",
        read: { type: "gap", from: ["ring"], to: ["lens"] },
        least: 0.0005,
      },
    ],
  },
  "productionGear-rig-panned": {
    create: () => gear("tripodCameraRig"),
    state: travelEndState("pan"),
    promises: [
      facingPromise("viewfinder", "z", 0),
      partReaches(
        "lensHood",
        "z",
        "min",
        -R.cameraDepth / 2 - R.lensLength,
        1e-6,
      ),
    ],
  },
  "productionGear-rig-panned-back": {
    create: () => gear("tripodCameraRig"),
    state: travelEndState("pan", "reverse"),
    promises: [facingPromise("viewfinder", "z", 0)],
  },
  "productionGear-rig-tilted-down": {
    create: () => gear("tripodCameraRig"),
    state: travelEndState("tilt"),
    promises: [facingPromise("viewfinder", "y", 90 - R.tiltDown), TIPPED_CLEAR],
  },
  "productionGear-rig-tilted": {
    create: () => gear("tripodCameraRig"),
    state: travelEndState("tilt", "reverse"),
    promises: [facingPromise("viewfinder", "y", 90 + R.tiltUp), TIPPED_CLEAR],
  },
  "productionGear-rig-focused-near": focused("travel"),
  "productionGear-rig-focused-far": focused("reverse"),
  "productionGear-stubby-stick": refusal(
    "clapperboard",
    { stickHeight: 0.06 },
    "The clap stick is a long bar.",
  ),
  "productionGear-thick-inner": refusal(
    "boomPole",
    { innerDiameter: 0.034 },
    "The inner tube runs inside the outer one.",
  ),
  "productionGear-short-inner": refusal(
    "boomPole",
    { extension: 1.3 },
    "The drawn-out inner tube stays in the outer one.",
  ),
  "productionGear-long-inner": refusal(
    "boomPole",
    { innerLength: 1.25 },
    "The inner tube is no longer than the outer one.",
  ),
  "productionGear-tall-lens": refusal(
    "tripodCameraRig",
    { cameraHeight: 0.1 },
    "The lens is no taller than the camera.",
  ),
  "productionGear-wide-lens": refusal(
    "tripodCameraRig",
    { cameraWidth: 0.1 },
    "The lens is no wider than the camera.",
  ),
  "productionGear-tipped-too-far-forward": refusal(
    "tripodCameraRig",
    { tiltDown: 80 },
    "The plate tipped forward stays clear of the pan base.",
  ),
  "productionGear-tipped-too-far-back": refusal(
    "tripodCameraRig",
    { tiltUp: 80 },
    "The plate tipped back stays clear of the pan base.",
  ),
  "productionGear-lens-on-slate": refusal(
    "clapperboard",
    { lensLength: 0.1 },
    OTHER_KIND_REASON,
  ),
};
