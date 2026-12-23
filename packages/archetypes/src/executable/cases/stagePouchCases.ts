import { AutoMovieArchetypeStagePouch } from "../../models/weapons/AutoMovieArchetypeStagePouch";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { COSTUME_INPUTS } from "./internal/COSTUME_INPUTS";

const LOCATION = {
  file: "src/executable/cases/stagePouchCases.ts",
  line: 32,
  column: 19,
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
    equals: 2.7 * 0.0254,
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
      AutoMovieArchetypeStagePouch.create(
        { location: LOCATION, ...COSTUME_INPUTS.pouch },
        3,
      ),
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
      AutoMovieArchetypeStagePouch.create(
        { location: LOCATION, ...COSTUME_INPUTS.pouch, slots: 7 },
        3,
      ),
    promises: [inTin("slot7")],
  },
  "stage-pouch-no-places": {
    create: () =>
      AutoMovieArchetypeStagePouch.create({
        location: LOCATION,
        ...COSTUME_INPUTS.pouch,
        slots: 0,
      }),
    refused: "Value outside the 1841 Ordnance Manual, the infantry cartridge box",
  },
  "stage-pouch-too-many-places": {
    create: () =>
      AutoMovieArchetypeStagePouch.create({
        location: LOCATION,
        ...COSTUME_INPUTS.pouch,
        slots: 21,
      }),
    refused: "Value outside the 1841 Ordnance Manual, the infantry cartridge box",
  },
  "stage-pouch-walls-over-its-tins": {
    create: () =>
      AutoMovieArchetypeStagePouch.create({
        location: LOCATION,
        ...COSTUME_INPUTS.pouch,
        wall: 0.004,
      }),
    refused: "The cartridge box, wide enough for its tins, is open between its walls.",
  },
  "stage-pouch-part-of-a-place": {
    create: () =>
      AutoMovieArchetypeStagePouch.create({
        location: LOCATION,
        ...COSTUME_INPUTS.pouch,
        slots: 2.5,
      }),
    refused: "Value outside the 1841 Ordnance Manual, the infantry cartridge box",
  },
};
