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
  "cameraStand-clamp-through-ring": refusal(
    "ringLightStand",
    { clampTravel: 0.12 },
    "The open clamp stands inside the ring.",
  ),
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
