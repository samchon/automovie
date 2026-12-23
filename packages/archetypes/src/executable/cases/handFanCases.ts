import { AutoMovieArchetypeHandFan } from "../../models/props/equipment/AutoMovieArchetypeHandFan";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { refusalCases } from "./internal/refusalCases";
import { spanPromise }from "./internal/spanPromise";
import { travelPromise } from "./internal/travelPromise";

const FILE = "src/executable/cases/handFanCases.ts";
const REFERENCE = AutoMovieArchetypeHandFan.REFERENCE;

/** A small fan of fewer and wider blades, and a small paddle. */
const OWN = {
  folding: {
    ribs: 13,
    radius: 0.2,
    ribWidth: 0.012,
    leafWidth: 0.04,
    thickness: 0.0015,
    openAngle: 120,
    stickLength: 0.07,
    mass: 0.06,
  },
  paddle: {
    handleLength: 0.1,
    handleDiameter: 0.014,
    bladeRadius: 0.085,
    thickness: 0.002,
    mass: 0.035,
  },
} as const;
type Folding = Partial<typeof REFERENCE.folding>;
/** The first two open blades each reach past the middle between them. */
const covered = (fan: typeof REFERENCE.folding) => {
  const step = ((fan.openAngle / (fan.ribs - 1)) * Math.PI) / 360;
  const middle = {
    x: -0.8 * fan.radius * Math.sin(step),
    y: 0.5 * fan.ribWidth + 0.8 * fan.radius * Math.cos(step),
  };
  return ["rib0", "rib1"].map((blade) => ({
    name: `${blade} reaches past the middle between it and its neighbour`,
    read: {
      type: "crossings" as const,
      from: { at: { ...middle, z: -0.01 } },
      to: { at: { ...middle, z: 0.04 } },
      parts: [blade],
    },
    least: 1,
  }));
};
const folding = (changes: Folding = {}) =>
  AutoMovieArchetypeHandFan.create({
    location: { file: FILE, line: 27, column: 3 },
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
      travelPromise("spread"),
      facingPromise("tip", "y", REFERENCE.folding.openAngle),
      facingPromise("face", "z", 0),
      ...covered(REFERENCE.folding),
    ],
  },
  "handFan-folding-own-sizes": {
    create: () => folding(OWN.folding),
    state: { spread: OWN.folding.openAngle },
    promises: [
      travelPromise("spread"),
      facingPromise("tip", "y", OWN.folding.openAngle),
      {
        name: "the pinch lies at the middle of the stick",
        read: { type: "size", site: "grip", of: "length" },
        equals: OWN.folding.stickLength / 2,
      },
      ...covered(OWN.folding),
    ],
  },
  "handFan-paddle-own-sizes": {
    create: () =>
      AutoMovieArchetypeHandFan.create({
        location: { file: FILE, line: 125, column: 7 },
        kind: "paddle",
        ...OWN.paddle,
      }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      {
        name: "the blade stands on the handle",
        read: { type: "extent", along: "y" },
        equals: OWN.paddle.handleLength + 2 * OWN.paddle.bladeRadius,
        within: 1e-3,
      },
    ],
  },
  "handFan-paddle": {
    create: () =>
      AutoMovieArchetypeHandFan.create({
        location: { file: FILE, line: 86, column: 7 },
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
    refused: "Coordinate outside travel on spread",
  },
  ...refusalCases(folding, {
    "handFan-folding-foot-wider-than-its-tip": [{ ribWidth: 0.05 }, "A blade is wider at its tip than at its foot."],
    "handFan-folding-stick-wider-than-long": [{ radius: 0.03 }, "The narrow stick is longer than it is wide."],
    "handFan-folding-stick-past-its-shoulder": [{ stickLength: 0.2 }, "A blade widens before its shoulder."],
  }),
};
