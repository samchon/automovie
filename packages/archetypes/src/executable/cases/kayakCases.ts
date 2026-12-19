import { AutoMovieArchetypeKayak } from "../../models/vehicles/water/AutoMovieArchetypeKayak";
import type { IArchetypeCase } from "./IArchetypeCase";

/** The Pungo 120 sea kayak, whose figures its maker states. */
export const kayakCases: Readonly<Record<string, IArchetypeCase>> = {
  "kayak-pungo-120": {
    create: () => AutoMovieArchetypeKayak.create({}, 7),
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
        name: "the seat sits 0.13 m aft of amidships",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "seat" },
          along: "z",
        },
        equals: -0.29 + 0.16,
        within: 1e-9,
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
        name: "the seat is 0.39 m wide",
        read: { type: "size", site: "seat", of: "width" },
        equals: 0.39,
      },
      {
        name: "the seat is 0.32 m deep",
        read: { type: "size", site: "seat", of: "depth" },
        equals: 0.32,
      },
    ],
  },
};
