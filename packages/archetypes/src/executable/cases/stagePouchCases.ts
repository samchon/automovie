import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeHolster } from "../../templates/weapons/AutoMovieArchetypeHolster";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { COSTUME_INPUTS } from "./internal/COSTUME_INPUTS";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";
import { asPartCase } from "./internal/asPartCase";

/** An author's tins: two of six rows, end to end. */
const LONGER_TINS = {
  tins: [
    { start: -0.084, length: 0.084, rows: 6 },
    { start: 0, length: 0.084, rows: 6 },
  ],
  column: 0.0085,
  across: 0.0342,
  along: 0.168,
  deep: 0.068,
} as const;

/** The named place lies on the floor of the tins' upper parts, 2.7 in deep. */
function inTin(site: string): IArchetypePromise {
  return {
    name: `${site} lies 2.7 inches below the box's top`,
    read: {
      type: "distance",
      from: { site },
      to: { parts: ["box"], align: { y: "max" } },
      along: "y",
    },
    equals: 2.7 * AutoMovieArchetypeUnits.INCH,
    within: 1e-9,
  };
}

/** A hook on the box's back turns toward the wearer. */
function facingWearer(site: string): IArchetypePromise {
  return {
    name: `the ${site} loop turns toward the wearer`,
    read: { type: "angle", from: { site, axis: "y" }, to: "x" },
    equals: 180,
    within: 1e-6,
  };
}

/** The costume cartridge box: places for tokens, its flap and its hooks. */
export const stagePouchCases: Readonly<Record<string, IArchetypeCase>> = {
  "stage-pouch-full": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeHolster.part(
        { kind: "pouch", ...COSTUME_INPUTS.pouch, kg: COSTUME_INPUTS.pouch.mass }), { seed: 3 }),
    promises: [
      inTin("slot1"),
      inTin("slot20"),
      facingWearer("strap"),
      facingWearer("belt"),
      {
        name: "the box stands on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["box"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "stage-pouch-seven-places": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeHolster.part(
        { kind: "pouch", ...COSTUME_INPUTS.pouch, kg: COSTUME_INPUTS.pouch.mass, slots: 7 }), { seed: 3 }),
    promises: [inTin("slot7")],
  },
  "stage-pouch-own-sizes": {
    create: () =>
      AutoMovieArchetypeHolster.part({
        kind: "pouch",
        ...COSTUME_INPUTS.pouch, kg: COSTUME_INPUTS.pouch.mass,
        sizes: "specimen",
        length: 0.22,
        thickness: 0.06,
        depth: 0.16,
        width: 0.23,
        wall: 0.004,
        slots: 3,
      }),
    state: travelEndState("lid"),
    promises: [
      travelPromise("lid"),
      inTin("slot3"),
      partReaches("box", "x", "max", 0.06),
      partReaches("beltLoopFront", "x", "min", -0.011),
      partReaches("strapLoopRear", "y", "max", 0.0475),
      ...placedAt("belt", { x: -0.003, y: 0.1, z: 0 }),
    ],
  },
  "stage-pouch-no-places": {
    create: () =>
      AutoMovieArchetypeHolster.part({
        kind: "pouch",
        ...COSTUME_INPUTS.pouch, kg: COSTUME_INPUTS.pouch.mass,
        slots: 0,
      }),
    faults: "Each cartridge stands in a place of the tins.",
  },
  "stage-pouch-too-many-places": {
    create: () =>
      AutoMovieArchetypeHolster.part({
        kind: "pouch",
        ...COSTUME_INPUTS.pouch, kg: COSTUME_INPUTS.pouch.mass,
        slots: 21,
      }),
    faults: "Each cartridge stands in a place of the tins.",
  },
  "stage-pouch-longer-tins": {
    create: () =>
      AutoMovieArchetypeHolster.part({
        kind: "pouch",
        ...COSTUME_INPUTS.pouch, kg: COSTUME_INPUTS.pouch.mass,
        build: { tins: LONGER_TINS },
        slots: 24,
      }),
    promises: [
      {
        name: "the last of 24 cartridges stands in the front tin's last row",
        read: { type: "distance", from: { at: {} }, to: { site: "slot24" }, along: "z" },
        equals: 0.077,
        within: 1e-9,
      },
    ],
  },
  "stage-pouch-walls-over-its-tins": {
    create: () =>
      AutoMovieArchetypeHolster.part({
        kind: "pouch",
        ...COSTUME_INPUTS.pouch, kg: COSTUME_INPUTS.pouch.mass,
        wall: 0.004,
      }),
    faults: true,
  },
  "stage-pouch-part-of-a-place": {
    create: () =>
      AutoMovieArchetypeHolster.part({
        kind: "pouch",
        ...COSTUME_INPUTS.pouch, kg: COSTUME_INPUTS.pouch.mass,
        slots: 2.5,
      }),
    faults: "Each cartridge stands in a place of the tins.",
  },
};
