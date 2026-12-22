import { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";

/**
 * An authored deadbolt: an 80 mm rise above the lever, a 22 mm cylinder standing
 * 8 mm proud, a 45 mm thumbturn bar and a quarter turn. No product was measured
 * for these figures.
 */
const DEADBOLT = {
  rise: 0.08,
  cylinderDiameter: 0.022,
  cylinderProjection: 0.008,
  thumbturnLength: 0.045,
  turn: 90,
} as const;

/** The same deadbolt above a plate door's 16 in push plate. */
const PLATE_DEADBOLT = { ...DEADBOLT, rise: 0.32 } as const;

/** What a hand and a key need of the door's lock and its knock panel. */
export const doorHardwareCases: Readonly<Record<string, IArchetypeCase>> = {
  "door-hardware-lock-shut": {
    create: () =>
      AutoMovieArchetypeDoor.create({ location: { file: "src/executable/cases/doorHardwareCases.ts", line: 25, column: 7 }, hardware: "lever", deadbolt: DEADBOLT }, 31),
    promises: [
      RESTING_PROMISE,
      {
        name: "the keyhole faces out of the exterior face",
        read: { type: "angle", from: { site: "keyhole", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the keyhole lies the deadbolt's rise above the hardware height",
        read: { type: "distance", from: { at: {} }, to: { site: "keyhole" }, along: "y" },
        equals: { read: { type: "dimension", id: "hardwareHeight" }, plus: { read: { type: "dimension", id: "deadboltRise" } } },
        within: 1e-9,
      },
      {
        name: "the keyhole stands at the outer face of the deadbolt cylinder",
        read: { type: "distance", from: { parts: ["leaf"], align: { z: "max" } }, to: { site: "keyhole" }, along: "z" },
        equals: { read: { type: "dimension", id: "deadboltCylinderProjection" } },
        within: 1e-9,
      },
      {
        name: "the deadbolt cylinder projects its authored length from the exterior face",
        read: { type: "distance", from: { parts: ["leaf"], align: { z: "max" } }, to: { parts: ["deadbolt-cylinder"], align: { z: "max" } }, along: "z" },
        equals: { read: { type: "dimension", id: "deadboltCylinderProjection" } },
        within: 1e-9,
      },
      {
        name: "the thumbturn faces into the interior",
        read: { type: "angle", from: { site: "deadboltThumbturn", axis: "y" }, to: "z" },
        equals: 180,
        within: 1e-6,
      },
      {
        name: "the thumbturn turns its authored quarter turn",
        read: { type: "size", site: "deadboltThumbturn", of: "travel" },
        equals: { read: { type: "dimension", id: "deadboltTurn" } },
        within: 1e-9,
      },
      {
        name: "the knock panel faces out of the exterior face",
        read: { type: "angle", from: { site: "knockPanel", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the knock panel lies on the leaf's exterior face",
        read: { type: "distance", from: { parts: ["leaf"], align: { z: "max" } }, to: { site: "knockPanel" }, along: "z" },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the knock panel spans the leaf across",
        read: { type: "size", site: "knockPanel", of: "width" },
        equals: { read: { type: "dimension", id: "width" } },
        within: 1e-9,
      },
    ],
  },
  "door-hardware-lock-open": {
    create: () =>
      AutoMovieArchetypeDoor.create({ location: { file: "src/executable/cases/doorHardwareCases.ts", line: 86, column: 7 }, hardware: "lever", deadbolt: DEADBOLT }, 31),
    state: { hinge: 70 },
    promises: [
      {
        name: "the open keyhole turns with the leaf",
        read: { type: "angle", from: { site: "keyhole", axis: "y" }, to: "z" },
        equals: 70,
        within: 1e-6,
      },
      {
        name: "the open keyhole stays the deadbolt's rise above the hardware height",
        read: { type: "distance", from: { at: {} }, to: { site: "keyhole" }, along: "y" },
        equals: { read: { type: "dimension", id: "hardwareHeight" }, plus: { read: { type: "dimension", id: "deadboltRise" } } },
        within: 1e-9,
      },
      {
        name: "the open thumbturn faces 110 degrees from +Z",
        read: { type: "angle", from: { site: "deadboltThumbturn", axis: "y" }, to: "z" },
        equals: 110,
        within: 1e-6,
      },
      {
        name: "the open knock panel turns with the leaf",
        read: { type: "angle", from: { site: "knockPanel", axis: "y" }, to: "z" },
        equals: 70,
        within: 1e-6,
      },
    ],
  },
  "door-hardware-plate-deadbolt": {
    create: () =>
      AutoMovieArchetypeDoor.create({ location: { file: "src/executable/cases/doorHardwareCases.ts", line: 117, column: 7 }, hardware: "plate", backset: 0.09, deadbolt: PLATE_DEADBOLT }, 31),
    promises: [
      RESTING_PROMISE,
      {
        name: "the plate door's keyhole faces out of the exterior face",
        read: { type: "angle", from: { site: "keyhole", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the plate door's keyhole stands its rise above the pull height",
        read: { type: "distance", from: { at: {} }, to: { site: "keyhole" }, along: "y" },
        equals: { read: { type: "dimension", id: "deadboltRise" }, plus: AutoMovieArchetypeDoor.PULL_HEIGHT },
        within: 1e-9,
      },
      {
        name: "the plate door's cylinder clears the push plate below it",
        read: { type: "distance", from: { parts: ["push-plate"], align: { y: "max" } }, to: { parts: ["deadbolt-cylinder"], align: { y: "min" } }, along: "y" },
        least: 0,
        within: 1e-9,
      },
    ],
  },
  "door-hardware-thumbturn-locked": {
    create: () =>
      AutoMovieArchetypeDoor.create({ location: { file: "src/executable/cases/doorHardwareCases.ts", line: 142, column: 7 }, hardware: "lever", deadbolt: DEADBOLT }, 31),
    state: { deadboltThumbturn: DEADBOLT.turn },
    promises: [
      {
        name: "the thumbturn reaches its authored turn",
        read: { type: "travel", joint: "deadboltThumbturn" },
        equals: DEADBOLT.turn,
        within: 1e-9,
      },
    ],
  },
  "door-hardware-deadbolt-past-its-stop": {
    create: () =>
      AutoMovieArchetypeDoor.create({ location: { file: "src/executable/cases/doorHardwareCases.ts", line: 155, column: 7 }, hardware: "lever", deadbolt: DEADBOLT }, 31),
    state: { deadboltThumbturn: 180 },
    refused: true,
  },
  "door-hardware-deadbolt-on-the-lever": {
    create: () =>
      AutoMovieArchetypeDoor.create({ location: { file: "src/executable/cases/doorHardwareCases.ts", line: 161, column: 7 }, hardware: "lever", deadbolt: { ...DEADBOLT, rise: 0.005 } }, 31),
    refused: true,
  },
  "door-hardware-deadbolt-wider-than-the-leaf": {
    create: () =>
      AutoMovieArchetypeDoor.create({ location: { file: "src/executable/cases/doorHardwareCases.ts", line: 166, column: 7 }, hardware: "lever", deadbolt: { ...DEADBOLT, cylinderDiameter: 2 } }, 31),
    refused: true,
  },
};
