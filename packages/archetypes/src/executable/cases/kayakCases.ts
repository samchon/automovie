import { AutoMovieArchetypeKayak } from "../../models/vehicles/water/AutoMovieArchetypeKayak";
import type { IArchetypeCase } from "./IArchetypeCase";

/** The Pungo 120 sea kayak, whose figures its maker states. */
export const kayakCases: Readonly<Record<string, IArchetypeCase>> = {
  "kayak-pungo-120": {
    create: () => AutoMovieArchetypeKayak.create({ location: { file: "src/executable/cases/kayakCases.ts", line: 7, column: 19 }, }, 7),
    promises: [
      {
        name: "the hull is 3.66 m long",
        read: { type: "extent", along: "z" },
        equals: 3.66,
        within: 0.02,
      },
      {
        name: "the hull is 0.74 m across the beam",
        read: { type: "extent", along: "x" },
        equals: 0.74,
        within: 0.02,
      },
      {
        name: "the seat contact lies on the seat pan's front edge",
        read: {
          type: "distance",
          from: { parts: ["seat-pan"], align: { z: "max" } },
          to: { site: "seat" },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the seat pan sits aft of amidships; how far is a construction estimate no source states",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["seat-pan"], align: { z: "center" } },
          along: "z",
        },
        most: 0,
      },
      {
        name: "the seat is centred between the rails",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "seat" },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the seat is as wide as its pan",
        read: { type: "size", site: "seat", of: "width" },
        equals: { read: { type: "extent", parts: ["seat-pan"], along: "x" } },
        within: 1e-9,
      },
      {
        name: "the seat is as deep as its pan",
        read: { type: "size", site: "seat", of: "depth" },
        equals: { read: { type: "extent", parts: ["seat-pan"], along: "z" } },
        within: 1e-9,
      },
    ],
  },
};
