import { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { FURNITURE_INPUTS } from "./internal/FURNITURE_INPUTS";

/** Blackler et al. 2018's chair seat height band, 0.43 to 0.457 m. */
const CHAIR: readonly [number, number] = [0.43, 0.457];

const location = {
  file: "src/executable/cases/seatCases.ts",
  line: 8,
  column: 1,
} as const;

/** A leg's own thickness, metres, which the rim covers. */
const LEG_DIAMETER: number = 0.04;

/** A stool's seat is a disc of the stated diameter whose top is at the stated height. */
function disc(
  kind: "stool" | "barStool",
  seatHeight: number,
  seatWidth: number,
): Readonly<Record<string, IArchetypeCase>> {
  return {
    [`seat-${kind}-${seatHeight.toFixed(3)}-${seatWidth}`]: {
      create: () =>
        AutoMovieArchetypeSeat.create({
          location,
          kind,
          ...FURNITURE_INPUTS.seat[kind],
          seatHeight,
          seatWidth,
        }),
      promises: [
        {
          name: "the seat disc's top is the seat height",
          read: {
            type: "distance",
            from: { at: { y: 0 } },
            to: { parts: ["seat"], align: { y: "max" } },
            along: "y",
          },
          equals: { read: { type: "dimension", id: "seatHeight" } },
          within: 1e-9,
        },
        {
          name: "the seat disc is as wide as the seat width across x",
          read: { type: "extent", parts: ["seat"], along: "x" },
          equals: { read: { type: "dimension", id: "seatWidth" } },
          within: 1e-9,
        },
        {
          name: "the seat disc is as wide across z",
          read: { type: "extent", parts: ["seat"], along: "z" },
          equals: { read: { type: "dimension", id: "seatWidth" } },
          within: 1e-9,
        },
        {
          name: "opposite legs stand under the rim",
          read: {
            type: "distance",
            from: { parts: ["leg-front-left"] },
            to: { parts: ["leg-back-right"] },
          },
          equals: {
            read: { type: "dimension", id: "seatWidth" },
            plus: -LEG_DIAMETER,
          },
          within: 1e-6,
        },
        {
          name: "the seat disc is level",
          read: { type: "angle", from: { site: "seat", axis: "y" }, to: "y" },
          equals: 0,
          within: 1e-6,
        },
      ],
    },
  };
}

/** The facts that make each kind of seat right beyond what every model keeps. */
export const seatCases: Readonly<Record<string, IArchetypeCase>> = {
  "seat-bench": {
    create: () =>
      AutoMovieArchetypeSeat.create({
        location,
        kind: "bench",
        ...FURNITURE_INPUTS.seat.bench,
        seatHeight: (0.43 + 0.485) / 2,
        seatDepth: (0.51 + 0.61) / 2,
      }),
    promises: [
      {
        name: "a bench seats two places of 610 mm each (NKBA)",
        read: { type: "size", site: "seat", of: "width" },
        equals: 2 * 0.61,
        within: 1e-12,
      },
      {
        name: "the left sitter's place is centred a quarter of the seat along",
        read: {
          type: "distance",
          from: { site: "seat", u: 0.25 },
          to: { site: "seat", u: 0.75 },
          along: "x",
        },
        equals: 0.61,
        within: 1e-12,
      },
      {
        name: "the seat stands at the midpoint of ADA 903.5's 0.43 to 0.485 m",
        read: {
          type: "distance",
          from: { at: { y: 0 } },
          to: { site: "seat", u: 0.25 },
          along: "y",
        },
        equals: (0.43 + 0.485) / 2,
        within: 1e-12,
      },
    ],
  },
  "seat-bench-three-places": {
    create: () =>
      AutoMovieArchetypeSeat.create(
        { location, kind: "bench", ...FURNITURE_INPUTS.seat.bench, places: 3 },
        31,
      ),
    promises: [
      {
        name: "each authored place has one seat width",
        read: { type: "size", site: "seat", of: "width" },
        equals: { read: { type: "dimension", id: "seatWidth" }, times: 3 },
        within: 1e-12,
      },
    ],
  },
  "seat-dining-one-place": {
    create: () =>
      AutoMovieArchetypeSeat.create(
        { location, kind: "dining", ...FURNITURE_INPUTS.seat.dining },
        31,
      ),
    promises: [
      {
        name: "one place has one seat width",
        read: { type: "size", site: "seat", of: "width" },
        equals: { read: { type: "dimension", id: "seatWidth" } },
        within: 1e-12,
      },
    ],
  },
  "seat-backless-bench": {
    create: () =>
      AutoMovieArchetypeSeat.create(
        {
          location,
          kind: "backlessBench",
          ...FURNITURE_INPUTS.seat.backlessBench,
          places: 3,
        },
        31,
      ),
    promises: [
      {
        name: "a backless bench seats three places of 610 mm (NKBA)",
        read: { type: "size", site: "seat", of: "width" },
        equals: 3 * 0.61,
        within: 1e-12,
      },
      {
        name: "a backless bench lies three places wide too",
        read: { type: "size", site: "lie", of: "width" },
        equals: 3 * 0.61,
        within: 1e-12,
      },
      {
        name: "the seat stands within ADA 903.5's 0.43 to 0.485 m",
        read: {
          type: "distance",
          from: { at: { y: 0 } },
          to: { site: "seat" },
          along: "y",
        },
        least: 0.43,
        most: 0.485,
      },
    ],
  },
  "seat-bar-stool": {
    create: () =>
      AutoMovieArchetypeSeat.create({
        location,
        kind: "barStool",
        ...FURNITURE_INPUTS.seat.barStool,
        seatHeight: 0.78,
        footrestDrop: (CHAIR[0] + CHAIR[1]) / 2,
      }),
    promises: [
      {
        name: "the footrest hangs a chair's seat height, the midpoint of Blackler et al. 2018's 0.43 to 0.457 m, under the seat",
        read: {
          type: "distance",
          from: { site: "footrest" },
          to: { site: "seat" },
          along: "y",
        },
        equals: (CHAIR[0] + CHAIR[1]) / 2,
        within: 1e-12,
      },
    ],
  },
  ...disc("stool", 0.43, 0.3),
  ...disc("stool", 0.457, 0.35),
  ...disc("barStool", 1.067 - 12 * 0.0254, 0.3),
  ...disc("barStool", 1.067 - 10 * 0.0254, 0.35),
  "seat-breakaway-chair": {
    create: () =>
      AutoMovieArchetypeSeat.create(
        {
          location,
          kind: "dining",
          ...FURNITURE_INPUTS.seat.dining,
          fractureEnergy: 40,
        },
        31,
      ),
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
    create: () =>
      AutoMovieArchetypeSeat.create(
        { location, kind: "dining", ...FURNITURE_INPUTS.seat.dining },
        31,
      ),
    promises: [
      {
        name: "a chair with no fracture energy stays whole under any hit",
        read: { type: "fragments", energy: 1e6 },
        equals: 0,
      },
    ] satisfies IArchetypePromise[],
  },
};
