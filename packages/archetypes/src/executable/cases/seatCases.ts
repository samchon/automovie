import { AutoMovieArchetypeSeat } from "../../furniture/AutoMovieArchetypeSeat";
import type { IArchetypeCase } from "./IArchetypeCase";

/** The facts that make each kind of seat right beyond what every model keeps. */
export const seatCases: Readonly<Record<string, IArchetypeCase>> = {
  "seat-bench": {
    create: () => AutoMovieArchetypeSeat.create({ kind: "bench" }),
    promises: [
      {
        name: "a bench seats two places of 610 mm each (NKBA)",
        read: { type: "size", site: "seat", of: "width" },
        equals: 2 * 0.61,
        within: 1e-12,
      },
    ],
  },
  "seat-bench-three-places": {
    create: () => AutoMovieArchetypeSeat.create({ kind: "bench", places: 3 }, 31),
    promises: [
      {
        name: "each authored place has one seat width",
        read: { type: "size", site: "seat", of: "width" },
        equals: { read: { type: "dimension", id: "seatWidth" }, times: 3 },
        within: 1e-12,
      },
    ],
  },
  "seat-bar-stool": {
    create: () =>
      AutoMovieArchetypeSeat.create({ kind: "barStool", seatHeight: 0.78 }),
    promises: [
      {
        name: "the footrest hangs a chair's seat height, the midpoint of Blackler et al. 2018's 0.43 to 0.457 m, under the seat",
        read: {
          type: "distance",
          from: { site: "footrest" },
          to: { site: "seat" },
          along: "y",
        },
        equals: 0.4435,
        within: 1e-12,
      },
    ],
  },
  "seat-breakaway-chair": {
    create: () =>
      AutoMovieArchetypeSeat.create({ kind: "dining", fractureEnergy: 40 }, 31),
    promises: [
      {
        name: "a hit of 39.9 J leaves the breakaway chair whole",
        read: { type: "fragments", energy: 39.9 },
        equals: 0,
      },
      {
        name: "a hit of 40 J breaks the four legs and the back off and keeps the seat",
        read: { type: "fragments", energy: 40 },
        equals: 5,
      },
    ],
  },
  "seat-dining-chair": {
    create: () => AutoMovieArchetypeSeat.create({ kind: "dining" }, 31),
    promises: [
      {
        name: "a chair with no fracture energy stays whole under any hit",
        read: { type: "fragments", energy: 1e6 },
        equals: 0,
      },
    ],
  },
};
