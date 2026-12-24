import { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";

const FILE = "src/executable/cases/doorHardwareCases.ts";

/**
 * An authored deadbolt: an 80 mm rise above the lever, a 22 mm cylinder standing
 * 8 mm proud, a 45 mm thumbturn bar and a quarter turn. No product was measured
 * for these figures.
 */
const DEADBOLT: AutoMovieArchetypeDoor.IDeadbolt = {
  rise: 0.08,
  cylinderDiameter: 0.022,
  cylinderProjection: 0.008,
  thumbturnLength: 0.045,
  turn: 90,
};

/** The same deadbolt above a plate door's 16 in push plate. */
const PLATE_DEADBOLT: AutoMovieArchetypeDoor.IDeadbolt = {
  ...DEADBOLT,
  rise: 0.32,
};

const lever = (
  change: Partial<AutoMovieArchetypeDoor.IDeadbolt> = {},
): ReturnType<IArchetypeCase["create"]> =>
  AutoMovieArchetypeDoor.create(
    {
      location: { file: FILE, line: 30, column: 3 },
      kind: "hinged",
      hinge: "right",
      hardware: "lever",
      deadbolt: { ...DEADBOLT, ...change },
    },
    31,
  );

const plate = (
  change: Partial<AutoMovieArchetypeDoor.IDeadbolt> = {},
): ReturnType<IArchetypeCase["create"]> =>
  AutoMovieArchetypeDoor.create(
    {
      location: { file: FILE, line: 42, column: 3 },
      kind: "hinged",
      hinge: "right",
      hardware: "plate",
      backset: 0.09,
      deadbolt: { ...PLATE_DEADBOLT, ...change },
    },
    31,
  );

/** The knock panel begins past the lock and the lever at the latch edge. */
const knockPanelClears = (parts: readonly string[]): IArchetypePromise => ({
  name: "the knock panel stays clear of the hardware",
  read: {
    type: "distance",
    from: { at: {} },
    to: { site: "knockPanel", u: 0 },
    along: "x",
  },
  least: { read: { type: "extent", parts, along: "x", end: "max" } },
});

/** What a hand and a key need of the door's lock and its knock panel. */
export const doorHardwareCases: Readonly<Record<string, IArchetypeCase>> = {
  "door-hardware-latch-shut": {
    create: () => lever(),
    promises: [
      {
        name: "the latch's bolt reaches into the jamb",
        read: {
          type: "distance",
          from: { parts: ["leaf"], align: { x: "min" } },
          to: { parts: ["latch-bolt"], align: { x: "min" } },
          along: "x",
        },
        equals: -0.0127,
        within: 1e-9,
      },
      {
        name: "the bolt lies free in the jamb's opening",
        read: { type: "gap", from: ["latch-bolt"], to: ["jamb-right"] },
        least: 0.001,
      },
      {
        name: "an undrawn deadbolt lies behind the leaf's edge",
        read: {
          type: "distance",
          from: { parts: ["leaf"], align: { x: "min" } },
          to: { parts: ["deadbolt-bolt"], align: { x: "min" } },
          along: "x",
        },
        least: 0,
        most: 0.001,
      },
    ],
  },
  "door-hardware-latch-drawn": {
    create: () =>
      AutoMovieArchetypeDoor.create(
        {
          location: { file: FILE, line: 30, column: 3 },
          kind: "hinged",
          hinge: "right",
          hardware: "knob",
          grip: 0.055,
          projection: 0.065,
          latchTurn: 45,
        },
        31,
      ),
    state: { latch: 45 },
    promises: [
      {
        name: "the turned knob draws the bolt out of the jamb",
        read: {
          type: "distance",
          from: { parts: ["leaf"], align: { x: "min" } },
          to: { parts: ["latch-bolt"], align: { x: "min" } },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "door-hardware-deadbolt-thrown": {
    create: () => lever(),
    state: { deadboltThumbturn: DEADBOLT.turn },
    promises: [
      {
        name: "the thumbturn throws the bolt into the jamb",
        read: {
          type: "distance",
          from: { parts: ["leaf"], align: { x: "min" } },
          to: { parts: ["deadbolt-bolt"], align: { x: "min" } },
          along: "x",
        },
        equals: -0.0245,
        within: 1e-9,
      },
      {
        name: "the thrown bolt lies free in the jamb's opening",
        read: { type: "gap", from: ["deadbolt-bolt"], to: ["jamb-right"] },
        least: 0.001,
      },
    ],
  },
  "door-stated-sizes": {
    create: () =>
      AutoMovieArchetypeDoor.create({
        location: { file: FILE, line: 30, column: 3 },
        kind: "hinged",
        hinge: "left",
        hardware: "lever",
        width: 0.7,
        height: 1.9,
        thickness: 0.03,
        backset: 0.05,
        grip: 0.1,
        projection: 0.05,
        hardwareHeight: 0.95,
        latchTurn: 50,
        swing: 160,
        mass: 20,
        build: { jamb: 0.08, frame: 0.14 },
      }, 31),
    state: { hinge: 160 },
    promises: [
      {
        name: "a door of the author's own is as wide as stated",
        read: { type: "dimension", id: "width" },
        equals: 0.7,
        within: 1e-9,
      },
      {
        name: "its frame is as tall as the leaf and the stated head",
        read: { type: "extent", parts: ["jamb-left", "head"], along: "y" },
        equals: 1.98,
        within: 1e-9,
      },
      {
        name: "it swings as far as stated",
        read: { type: "size", site: "hinge", of: "travel" },
        equals: 160,
      },
    ],
  },
  "door-stated-width-beside-a-nominal-one": {
    create: () =>
      AutoMovieArchetypeDoor.create(
        {
          location: { file: FILE, line: 30, column: 3 },
          kind: "hinged",
          hinge: "left",
          hardware: "lever",
          nominalWidth: "3ft0in",
          width: 0.7,
        },
        31,
      ),
    faults: true,
  },
  "door-hardware-lock-shut": {
    create: () => lever(),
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
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "keyhole" },
          along: "y",
        },
        equals: {
          read: { type: "dimension", id: "hardwareHeight" },
          plus: { read: { type: "dimension", id: "deadboltRise" } },
        },
        within: 1e-9,
      },
      {
        name: "the keyhole stands at the outer face of the deadbolt cylinder",
        read: {
          type: "distance",
          from: { parts: ["leaf"], align: { z: "max" } },
          to: { site: "keyhole" },
          along: "z",
        },
        equals: {
          read: { type: "dimension", id: "deadboltCylinderProjection" },
        },
        within: 1e-9,
      },
      {
        name: "the deadbolt cylinder projects its authored length from the exterior face",
        read: {
          type: "distance",
          from: { parts: ["leaf"], align: { z: "max" } },
          to: { parts: ["deadbolt-cylinder"], align: { z: "max" } },
          along: "z",
        },
        equals: {
          read: { type: "dimension", id: "deadboltCylinderProjection" },
        },
        within: 1e-9,
      },
      {
        name: "the thumbturn faces into the interior",
        read: {
          type: "angle",
          from: { site: "deadboltThumbturn", axis: "y" },
          to: "z",
        },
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
        read: {
          type: "angle",
          from: { site: "knockPanel", axis: "y" },
          to: "z",
        },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the knock panel lies on the leaf's exterior face",
        read: {
          type: "distance",
          from: { parts: ["leaf"], align: { z: "max" } },
          to: { site: "knockPanel" },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "a knock may land anywhere up the leaf",
        read: {
          type: "distance",
          from: { site: "knockPanel", v: 0 },
          to: { site: "knockPanel", v: 1 },
        },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
      knockPanelClears(["deadbolt-cylinder", "pull-stem", "pull-grip"]),
    ],
  },
  // An authored knob; no product was measured for it.
  "door-hardware-knob": {
    create: () =>
      AutoMovieArchetypeDoor.create(
        {
          location: { file: FILE, line: 30, column: 3 },
          kind: "hinged",
          hinge: "right",
          hardware: "knob",
          grip: 0.055,
          projection: 0.065,
          latchTurn: 45,
        },
        31,
      ),
    promises: [knockPanelClears(["pull-stem", "pull-grip"])],
  },
  "door-hardware-sliding": {
    create: () =>
      AutoMovieArchetypeDoor.create(
        { location: { file: FILE, line: 30, column: 3 }, hinge: "right", kind: "sliding" },
        31,
      ),
    promises: [knockPanelClears(["pull-bar"])],
  },
  "door-hardware-slid-into-its-pocket": {
    create: () =>
      AutoMovieArchetypeDoor.create(
        { location: { file: FILE, line: 30, column: 3 }, hinge: "right", kind: "sliding", width: 0.9 },
        31,
      ),
    state: { slide: 0.8 },
    promises: [
      {
        name: "the leaf runs free between the halves of its jamb",
        read: {
          type: "gap",
          from: ["leaf"],
          to: ["jamb-pocket-front", "jamb-pocket-back"],
        },
        equals: AutoMovieArchetypeDoor.BUILD.strike,
        within: 1e-6,
      },
      {
        name: "the pull bars stay in the opening",
        read: {
          type: "gap",
          from: ["pull-bar", "push-bar"],
          to: ["jamb-pocket-front", "jamb-pocket-back"],
        },
        least: 0,
      },
    ],
  },
  "door-hardware-lock-open": {
    create: () => lever(),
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
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "keyhole" },
          along: "y",
        },
        equals: {
          read: { type: "dimension", id: "hardwareHeight" },
          plus: { read: { type: "dimension", id: "deadboltRise" } },
        },
        within: 1e-9,
      },
      {
        name: "the open thumbturn faces 110 degrees from +Z",
        read: {
          type: "angle",
          from: { site: "deadboltThumbturn", axis: "y" },
          to: "z",
        },
        equals: 110,
        within: 1e-6,
      },
      {
        name: "the open knock panel turns with the leaf",
        read: {
          type: "angle",
          from: { site: "knockPanel", axis: "y" },
          to: "z",
        },
        equals: 70,
        within: 1e-6,
      },
    ],
  },
  "door-hardware-plate-deadbolt": {
    create: () => plate(),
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
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "keyhole" },
          along: "y",
        },
        equals: {
          read: { type: "dimension", id: "deadboltRise" },
          plus: AutoMovieArchetypeDoor.PULL_HEIGHT,
        },
        within: 1e-9,
      },
      {
        name: "the plate door's cylinder clears the push plate below it",
        read: {
          type: "distance",
          from: { parts: ["push-plate"], align: { y: "max" } },
          to: { parts: ["deadbolt-cylinder"], align: { y: "min" } },
          along: "y",
        },
        least: 0,
        within: 1e-9,
      },
      knockPanelClears(["deadbolt-cylinder", "pull-bar"]),
    ],
  },
  "door-hardware-thumbturn-locked": {
    create: () => lever(),
    state: { deadboltThumbturn: DEADBOLT.turn },
    promises: [
      {
        name: "the turned thumbturn stands upright",
        read: { type: "extent", parts: ["deadbolt-thumbturn"], along: "y" },
        equals: { read: { type: "dimension", id: "deadboltThumbturnLength" } },
        within: 1e-9,
      },
      {
        name: "the upright thumbturn clears the lever below it",
        read: {
          type: "gap",
          from: ["deadbolt-thumbturn"],
          to: ["push-stem", "push-grip"],
        },
        least: 0.02,
      },
      {
        name: "the thumbturn clears the jamb beside the latch edge",
        read: {
          type: "gap",
          from: ["deadbolt-thumbturn"],
          to: ["jamb-left", "jamb-right"],
        },
        least: 0.02,
      },
    ],
  },
  "door-hardware-plate-thumbturn-locked": {
    create: () => plate(),
    state: { deadboltThumbturn: PLATE_DEADBOLT.turn },
    promises: [
      {
        name: "the upright thumbturn clears the push plate below it",
        read: {
          type: "gap",
          from: ["deadbolt-thumbturn"],
          to: ["push-plate"],
        },
        least: 0.01,
      },
    ],
  },
  "door-hardware-deadbolt-past-its-stop": {
    create: () => lever(),
    state: { deadboltThumbturn: 180 },
    faults: true,
  },
  "door-hardware-deadbolt-on-the-lever": {
    create: () => lever({ rise: 0.005 }),
    faults: true,
  },
  "door-hardware-thumbturn-onto-the-lever": {
    create: () => lever({ rise: 0.03 }),
    faults: true,
  },
  "door-hardware-thumbturn-into-the-jamb": {
    create: () => lever({ rise: 0.2, thumbturnLength: 0.18 }),
    faults: true,
  },
  "door-hardware-deadbolt-wider-than-the-leaf": {
    create: () => lever({ cylinderDiameter: 2 }),
    faults: true,
  },
};
