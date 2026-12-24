import { AutoMovieArchetypeSeatbeltTongue } from "../../models/vehicles/land/AutoMovieArchetypeSeatbeltTongue";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { facingPromise } from "./internal/facingPromise";

const tongue = (
  changes: Partial<
    Record<AutoMovieArchetypeSeatbeltTongue.Dimension, number>
  > = {},
): ReturnType<IArchetypeCase["create"]> =>
  AutoMovieArchetypeSeatbeltTongue.create({
    location: {
      file: "src/executable/cases/seatbeltTongueCases.ts",
      line: 11,
      column: 3,
    },
    ...AutoMovieArchetypeSeatbeltTongue.REFERENCE,
    ...changes,
  });

/** What a hand and a buckle need of the tongue. */
export const seatbeltTongueCases: Readonly<Record<string, IArchetypeCase>> = {
  "seatbelt-tongue": {
    create: () => tongue(),
    promises: [
      MASS_PROMISE,
      facingPromise("tip", "y", 0),
      facingPromise("slot", "z", 0),
      {
        name: "the webbing's way through the slot is open",
        read: {
          type: "crossings",
          from: { site: "slot", offset: { y: -0.05 } },
          to: { site: "slot", offset: { y: 0.05 } },
        },
        equals: 0,
      },
      {
        name: "the blade reaches its length past the shoulder",
        read: {
          type: "distance",
          from: { parts: ["plate"], align: { y: "min" } },
          to: { site: "tip" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "bladeLength" } },
      },
      {
        // Halfway up the window, 5 mm of steel below it and 8 mm high.
        name: "a buckle's catch goes through the blade's window",
        read: {
          type: "crossings",
          from: { at: { y: -0.011, z: -0.02 } },
          to: { at: { y: -0.011, z: 0.02 } },
        },
        equals: 0,
      },
      {
        name: "steel closes the blade below its window",
        read: {
          type: "crossings",
          from: { at: { y: -0.0175, z: -0.02 } },
          to: { at: { y: -0.0175, z: 0.02 } },
        },
        least: 1,
      },
    ],
  },
  "seatbelt-tongue-window-through-its-end": {
    create: () => tongue({ windowHeight: 0.018 }),
    refused: "The blade's window lies below its shoulder.",
  },
  "seatbelt-tongue-window-wider-than-its-blade": {
    create: () => tongue({ windowWidth: 0.03 }),
    refused: "The blade goes round its window.",
  },
  "seatbelt-tongue-wide-slot": {
    create: () => tongue({ slotWidth: 0.07 }),
    refused: "The plate goes round the slot.",
  },
};
