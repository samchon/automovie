import { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import type { IArchetypeCase } from "./IArchetypeCase";
import { CART_INPUTS } from "./internal/CART_INPUTS";

/**
 * Carter's chariot 122 from the tomb of Tutankhamun has a pole 256 cm long (the
 * Griffith Institute's transcription of his notes, TAA i.3.8.17,
 * https://tutankhamun.griffith.ox.ac.uk/scientific-notes/taa-i38-chariots/taa-i3817;
 * its row 122 has every column filled, so the figure is read from its place).
 * The chariot stands on the floor, its axle under the origin, and its pole runs
 * ahead along `+Z` from the axle to the yoke, where `coupling` is.
 */
export const chariotPoleCases: Readonly<Record<string, IArchetypeCase>> = {
  "chariot-carter-122-pole": {
    create: () =>
      AutoMovieArchetypeCart.create({ location: { file: "src/executable/cases/chariotPoleCases.ts", line: 15, column: 7 },  kind: "chariot", ...CART_INPUTS.chariot, model: "carter122" }, 1),
    promises: [
      {
        name: "the coupling stands the pole's 256 cm from the axle, to the 1 cm of Carter's figure and the pole's own thickness",
        read: {
          type: "distance",
          from: { parts: ["wheel-left", "wheel-right"], align: { y: "center", z: "center", x: "center" } },
          to: { site: "coupling" },
        },
        equals: 2.56,
        within: 0.02,
      },
      {
        name: "the coupling is ahead of the axle",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "coupling" },
          along: "z",
        },
        least: 0,
      },
      {
        name: "the coupling stands in the chariot's middle, across",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "coupling" },
          along: "x",
        },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the wheels rest on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["wheel-left", "wheel-right"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-3,
      },
    ],
  },
};
