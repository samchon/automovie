import { AutoMovieArchetypeBookcase } from "../../furniture/AutoMovieArchetypeBookcase";
import { AutoMovieArchetypeLoad } from "../../furniture/AutoMovieArchetypeLoad";
import type { IArchetypeCase } from "./IArchetypeCase";

/** The facts that make each furnishing right beyond what every model keeps. */
export const furnitureCases: Readonly<Record<string, IArchetypeCase>> = {
  "furniture-load-crate": {
    create: () =>
      AutoMovieArchetypeLoad.create({ kind: "crate", mass: 2.5, load: 22.5 }),
    promises: [
      {
        name: "a crate weighs its own mass and its contents together",
        read: { type: "mass" },
        equals: 25,
        within: 1e-12,
      },
    ],
  },
  "furniture-load-sack": {
    create: () => AutoMovieArchetypeLoad.create({ kind: "sack", load: 0 }),
    promises: [
      {
        name: "a sack weighs its full 25 kg",
        read: { type: "mass" },
        equals: 25,
        within: 1e-12,
      },
    ],
  },
  "furniture-bookcase": {
    create: () => AutoMovieArchetypeBookcase.create({}, 4),
    promises: [
      {
        name: "the five shelves divide the height into six equal steps (BILLY)",
        read: {
          type: "distance",
          from: { site: "shelf1" },
          to: { site: "shelf2" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" }, times: 1 / 6 },
        within: 1e-9,
      },
    ],
  },
};
