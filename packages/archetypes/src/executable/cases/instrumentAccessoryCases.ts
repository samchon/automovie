import { AutoMovieArchetypeInstrumentAccessory } from "../../models/music/AutoMovieArchetypeInstrumentAccessory";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { facingPromise } from "./internal/facingPromise";

const FILE = "src/executable/cases/instrumentAccessoryCases.ts";
const REFERENCE = AutoMovieArchetypeInstrumentAccessory.REFERENCE;

/** What a player needs of the straps and the plectrum. */
export const instrumentAccessoryCases: Readonly<
  Record<string, IArchetypeCase>
> = {
  "instrument-accessory-guitar-strap": {
    create: () =>
      AutoMovieArchetypeInstrumentAccessory.create({
        location: { file: FILE, line: 15, column: 7 },
        kind: "guitarStrap",
        ...REFERENCE.guitarStrap,
      }),
    promises: [
      MASS_PROMISE,
      facingPromise("shoulder", "y", 180),
      {
        name: "the ends hang the clear span and one band apart",
        read: {
          type: "distance",
          from: { site: "tailEnd" },
          to: { site: "heelEnd" },
          along: "x",
        },
        equals: {
          read: { type: "dimension", id: "span" },
          plus: { read: { type: "dimension", id: "thickness" } },
        },
      },
      {
        name: "the ends hang the drop below the shoulder",
        read: {
          type: "distance",
          from: { site: "heelEnd" },
          to: { site: "shoulder" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "drop" } },
      },
    ],
  },
  "instrument-accessory-saxophone-strap": {
    create: () =>
      AutoMovieArchetypeInstrumentAccessory.create({
        location: { file: FILE, line: 48, column: 7 },
        kind: "saxophoneStrap",
        ...REFERENCE.saxophoneStrap,
      }),
    promises: [
      MASS_PROMISE,
      {
        name: "the hook hangs straight below the neck",
        read: {
          type: "distance",
          from: { site: "neck" },
          to: { site: "hook" },
          along: "x",
        },
        equals: 0,
      },
      {
        name: "the hook hangs below the loop and its lead",
        read: {
          type: "distance",
          from: { site: "hook" },
          to: { site: "neck" },
          along: "y",
        },
        least: { read: { type: "dimension", id: "neckDrop" } },
      },
    ],
  },
  "instrument-accessory-plectrum": {
    create: () =>
      AutoMovieArchetypeInstrumentAccessory.create({
        location: { file: FILE, line: 78, column: 7 },
        kind: "plectrum",
        ...REFERENCE.plectrum,
      }),
    promises: [
      MASS_PROMISE,
      facingPromise("pickTip", "z", 0),
      {
        name: "the plectrum is pinched across its thickness",
        read: { type: "size", site: "pick", of: "aperture" },
        equals: { read: { type: "extent", along: "y" } },
      },
      {
        name: "the tip lies the plectrum's length ahead of its butt",
        read: {
          type: "distance",
          from: { parts: ["plate"], align: { z: "min" } },
          to: { site: "pickTip" },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "length" } },
      },
    ],
  },
};
