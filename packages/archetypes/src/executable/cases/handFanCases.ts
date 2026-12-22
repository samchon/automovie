import { AutoMovieArchetypeHandFan } from "../../models/props/equipment/AutoMovieArchetypeHandFan";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";
import { travelEndPromise } from "./internal/travelEndPromise";

const FILE = "src/executable/cases/handFanCases.ts";
const REFERENCE = AutoMovieArchetypeHandFan.REFERENCE;

/** Half the turn between two neighbouring blades of the open fan, radians. */
const HALF_STEP =
  ((REFERENCE.folding.openAngle / (REFERENCE.folding.ribs - 1)) * Math.PI) /
  360;

/** The middle between the first two open blades, near their shoulders. */
const BETWEEN = {
  x: -0.8 * REFERENCE.folding.radius * Math.sin(HALF_STEP),
  y:
    0.5 * REFERENCE.folding.ribWidth +
    0.8 * REFERENCE.folding.radius * Math.cos(HALF_STEP),
};

const folding = (changes: { ribWidth?: number } = {}) =>
  AutoMovieArchetypeHandFan.create({
    location: { file: FILE, line: 26, column: 3 },
    kind: "folding",
    ...REFERENCE.folding,
    ...changes,
  });

/** What the folding and paddle fans promise. */
export const handFanCases: Readonly<Record<string, IArchetypeCase>> = {
  "handFan-folding": {
    create: () => folding(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      {
        name: "a blade reaches from its rounded foot to the radius",
        read: { type: "extent", along: "y", parts: ["rib0"] },
        equals: {
          read: { type: "dimension", id: "radius" },
          plus: { read: { type: "dimension", id: "ribWidth" }, times: 0.5 },
        },
      },
      {
        name: "the closed blades lie one on another",
        read: {
          type: "extent",
          along: "z",
          parts: ["rib0", `rib${REFERENCE.folding.ribs - 1}`],
        },
        equals: {
          read: { type: "dimension", id: "thickness" },
          times: REFERENCE.folding.ribs,
        },
      },
      facingPromise("grip", "x", 0),
      facingPromise("face", "z", 0),
    ],
  },
  "handFan-folding-spread": {
    create: () => folding(),
    state: { spread: REFERENCE.folding.openAngle },
    promises: [
      travelEndPromise("spread"),
      facingPromise("tip", "y", REFERENCE.folding.openAngle),
      facingPromise("face", "z", 0),
      ...["rib0", "rib1"].map((blade) => ({
        name: `${blade} reaches past the middle between it and its neighbour`,
        read: {
          type: "crossings" as const,
          from: { at: { ...BETWEEN, z: -0.01 } },
          to: { at: { ...BETWEEN, z: 0.04 } },
          parts: [blade],
        },
        least: 1,
      })),
    ],
  },
  "handFan-paddle": {
    create: () =>
      AutoMovieArchetypeHandFan.create({
        location: { file: FILE, line: 85, column: 7 },
        kind: "paddle",
        ...REFERENCE.paddle,
      }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("y", "handleLength", ["handle"]),
      facingPromise("face", "z", 0),
    ],
  },
  "handFan-folding-spread-past-its-stop": {
    create: () => folding(),
    state: { spread: 170 },
    refused: true,
  },
  "handFan-folding-foot-wider-than-its-tip": {
    create: () => folding({ ribWidth: 0.05 }),
    refused: true,
  },
};
