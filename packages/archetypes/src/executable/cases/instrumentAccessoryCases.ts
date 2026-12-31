import { AutoMovieArchetypeInstrumentAccessory } from "../../templates/music/AutoMovieArchetypeInstrumentAccessory";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { facingPromise } from "./internal/facingPromise";

const REFERENCE = AutoMovieArchetypeInstrumentAccessory.REFERENCE;

/** What a player needs of the straps and the plectrum. */
export const instrumentAccessoryCases: Readonly<
  Record<string, IArchetypeCase>
> = {
  "instrument-accessory-guitar-strap": {
    create: () =>
      AutoMovieArchetypeInstrumentAccessory.part({
        kind: "guitarStrap",
        ...REFERENCE.guitarStrap,
        kg: REFERENCE.guitarStrap.mass,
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
      AutoMovieArchetypeInstrumentAccessory.part({
        kind: "saxophoneStrap",
        ...REFERENCE.saxophoneStrap,
        kg: REFERENCE.saxophoneStrap.mass,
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
      AutoMovieArchetypeInstrumentAccessory.part({
        kind: "plectrum",
        ...REFERENCE.plectrum,
        kg: REFERENCE.plectrum.mass,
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
  "instrument-accessory-plectrum-of-its-author": {
    create: () =>
      AutoMovieArchetypeInstrumentAccessory.part({
        kind: "plectrum",
        ...REFERENCE.plectrum,
        kg: REFERENCE.plectrum.mass,
        length: 0.024,
        width: 0.016,
        build: {
          outline: [
            { out: 0.12, up: 0.5 },
            { out: 0.4, up: 0.3 },
            { out: 0.5, up: 0 },
            { out: 0.4, up: -0.36 },
            { out: 0.15, up: -0.5 },
          ],
        },
      }),
    promises: [
      MASS_PROMISE,
      {
        name: "the author's teardrop is as wide as stated at its own widest place",
        read: { type: "extent", parts: ["plate"], along: "x" },
        equals: 0.016,
        within: 1e-9,
      },
    ],
  },
  "instrument-accessory-plectrum-zero-mass-faulty": {
    create: () =>
      AutoMovieArchetypeInstrumentAccessory.part({
        kind: "plectrum",
        ...REFERENCE.plectrum,
        kg: 0,
      }),
    faults: true,
  },
  "instrument-accessory-saxophone-hook-nearly-shut": {
    create: () =>
      AutoMovieArchetypeInstrumentAccessory.part({
        kind: "saxophoneStrap",
        ...REFERENCE.saxophoneStrap,
        kg: REFERENCE.saxophoneStrap.mass,
        build: { hookMouth: 30 },
      }),
    promises: [
      MASS_PROMISE,
      {
        name: "the hook closes on both sides",
        read: { type: "extent", parts: ["hook"], along: "x" },
        equals: { read: { type: "dimension", id: "hookRadius" }, times: 2, plus: { read: { type: "dimension", id: "cordDiameter" }, times: 0.5 } },
        within: 0.0005,
      },
    ],
  },
};
