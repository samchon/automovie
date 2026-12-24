import { AutoMovieArchetypeCameraStand } from "../../models/props/equipment/AutoMovieArchetypeCameraStand";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { partReaches } from "./internal/partReaches";
import { travelEndState } from "./internal/travelEndState";

const T = AutoMovieArchetypeCameraStand.REFERENCE.tripod;

type Changes = Partial<Record<AutoMovieArchetypeCameraStand.Dimension, number>>;

const stand = (kind: AutoMovieArchetypeCameraStand.Kind, changes: Changes = {}) =>
  AutoMovieArchetypeCameraStand.create({
    location: { file: "src/executable/cases/cameraStandCases.ts", line: 15, column: 3 },
    kind,
    ...AutoMovieArchetypeCameraStand.REFERENCE[kind],
    ...changes,
  });

const refusal = (
  kind: AutoMovieArchetypeCameraStand.Kind,
  changes: Changes,
  reason: string,
): IArchetypeCase => ({ create: () => stand(kind, changes), refused: reason });

/** Top of the clamp's lower jaw on the plain tripod at rest. */
const JAW = T.columnHeight + T.columnDiameter / 2 + T.plateThickness;

const columnInSleeve = (length: number): IArchetypePromise => ({
  name: `${length} m of the column stay in the sleeve`,
  read: {
    type: "distance",
    from: { parts: ["column"], align: { y: "min" } },
    to: { parts: ["sleeve"], align: { y: "max" } },
    along: "y",
  },
  equals: length,
  within: 1e-9,
});

/** What a camera, a phone and a presenter need of the stand. */
export const cameraStandCases: Readonly<Record<string, IArchetypeCase>> = {
  "cameraStand-tripod": {
    create: () => stand("tripod"),
    promises: [
      RESTING_PROMISE,
      facingPromise("lensTarget", "z", 0),
      facingPromise("mountSocket", "y", 0),
      columnInSleeve(T.overlap),
      partReaches("lowerJaw", "y", "max", JAW),
      {
        name: "the jaws hold a phone's width between them",
        read: { type: "gap", from: ["lowerJaw"], to: ["upperJaw"] },
        equals: T.clampHeight,
        within: 1e-6,
      },
    ],
  },
  "cameraStand-ring-light": {
    create: () => stand("ringLightStand"),
    promises: [
      RESTING_PROMISE,
      facingPromise("lensTarget", "z", 0),
      ...(["x", "y", "z"] as const).map(
        (along): IArchetypePromise => ({
          name: `the lens looks through the ring's middle along ${along}`,
          read: {
            type: "distance",
            from: { parts: ["ring"] },
            to: { site: "lensTarget" },
            along,
          },
          equals: 0,
          within: 1e-6,
        }),
      ),
    ],
  },
  "cameraStand-raised": {
    create: () => stand("tripod"),
    state: travelEndState("height"),
    promises: [
      partReaches("lowerJaw", "y", "max", JAW + T.columnTravel),
      columnInSleeve(T.overlap - T.columnTravel),
    ],
  },
  "cameraStand-panned": {
    create: () => stand("tripod"),
    state: travelEndState("pan"),
    promises: [facingPromise("lensTarget", "z", T.panTravel)],
  },
  "cameraStand-panned-back": {
    create: () => stand("tripod"),
    state: travelEndState("pan", "reverse"),
    promises: [facingPromise("lensTarget", "z", T.panTravel)],
  },
  "cameraStand-tipped-down": {
    create: () => stand("tripod"),
    state: travelEndState("tilt"),
    promises: [facingPromise("lensTarget", "y", 90 + T.tiltDown)],
  },
  "cameraStand-tipped-up": {
    create: () => stand("tripod"),
    state: travelEndState("tilt", "reverse"),
    promises: [facingPromise("lensTarget", "y", 90 - T.tiltUp)],
  },
  "cameraStand-clamp-open": {
    create: () => stand("tripod"),
    state: travelEndState("clampOpening"),
    promises: [
      {
        name: "the drawn jaw widens the clamp by its travel",
        read: { type: "gap", from: ["lowerJaw"], to: ["upperJaw"] },
        equals: T.clampHeight + T.clampTravel,
        within: 1e-6,
      },
    ],
  },
  "cameraStand-switched": {
    create: () => stand("tripod"),
    state: travelEndState("powerSwitch"),
    promises: [
      partReaches(
        "powerKnob",
        "z",
        "max",
        0.6 * T.columnDiameter + 0.3 * T.switchDiameter - T.switchTravel,
      ),
    ],
  },
  "cameraStand-ring-on-tripod": refusal(
    "tripod",
    { ringDiameter: 0.3 },
    OTHER_KIND_REASON,
  ),
  "cameraStand-short-sleeve": refusal(
    "tripod",
    { hubHeight: 0.7 },
    "The sleeve has room above the hub for its grip and switch.",
  ),
  "cameraStand-column-out-of-sleeve": refusal(
    "tripod",
    { columnTravel: 0.3 },
    "The raised column stays in its sleeve.",
  ),
  "cameraStand-sunk-switch": refusal(
    "tripod",
    { switchTravel: 0.01 },
    "The pressed switch stays proud of the sleeve.",
  ),
  "cameraStand-clamp-through-ring": {
    create: () => stand("ringLightStand", { clampTravel: 0.12 }),
    refused: true,
  },
  "cameraStand-clamp-as-wide-as-the-ring": {
    create: () => stand("ringLightStand", { plateWidth: 0.32 }),
    refused: true,
  },
  "cameraStand-feet-within-the-hub": refusal(
    "tripod",
    { spread: 0.04 },
    "The feet stand further out than the legs' pivots.",
  ),
  "cameraStand-folded": {
    create: () => stand("tripod"),
    state: travelEndState({ legFold0: "travel", legFold1: "travel", legFold2: "travel" }),
    promises: [
      {
        name: "the folded legs hang under the hub",
        read: { type: "extent", parts: ["leg-0", "leg-1", "leg-2", "legRod-0", "legRod-1", "legRod-2"], along: "x" },
        most: 0.09,
      },
    ],
  },
  "cameraStand-legs-pushed-in": {
    create: () => stand("tripod"),
    state: travelEndState({ legSection0: "travel", legSection1: "travel", legSection2: "travel" }),
    promises: [
      {
        name: "each foot rises along its leg",
        read: { type: "extent", parts: ["legRod-0", "legRod-1", "legRod-2"], along: "y", end: "min" },
        least: 0.1,
      },
    ],
  },
  "cameraStand-table-tripod": {
    create: () =>
      AutoMovieArchetypeCameraStand.create({
        location: { file: "src/executable/cases/cameraStandCases.ts", line: 215, column: 7 },
        kind: "tripod",
        ...T,
        spread: 0.24,
        hubHeight: 0.12,
        legDiameter: 0.012,
        columnDiameter: 0.02,
        columnHeight: 0.36,
        columnTravel: 0.06,
        overlap: 0.08,
        clampHeight: 0.07,
        mass: 0.4,
        build: { sleeve: 1.6, bore: 1.1 },
      }),
    promises: [
      RESTING_PROMISE,
      columnInSleeve(0.08),
      partReaches("sleeve", "x", "max", 0.016),
      partReaches("lowerJaw", "y", "max", 0.378),
    ],
  },
  "cameraStand-small-ring-light": {
    create: () => stand("ringLightStand", { ringDiameter: 0.24, ringThickness: 0.02, columnHeight: 0.9, overlap: 0.15, columnTravel: 0.1 }),
    promises: [
      RESTING_PROMISE,
      columnInSleeve(0.15),
      {
        name: "the ring is as wide as given",
        read: { type: "extent", parts: ["ring"], along: "x" },
        equals: 0.26,
        within: 1e-3,
      },
    ],
  },
  "cameraStand-ring-clamp-open": {
    create: () => stand("ringLightStand"),
    state: travelEndState("clampOpening"),
    promises: [
      {
        name: "the open clamp stands inside the ring",
        read: {
          type: "gap",
          from: ["upperJaw", "lowerJaw", "clampBack"],
          to: ["ring"],
        },
        least: 0.03,
      },
    ],
  },
};
