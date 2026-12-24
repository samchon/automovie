import { AutoMovieArchetypeHighChair } from "../../models/furniture/AutoMovieArchetypeHighChair";
import { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { FURNITURE_INPUTS } from "./internal/FURNITURE_INPUTS";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { faultyCases } from "./internal/faultyCases";
import { standsOnFloor } from "./internal/standsOnFloor";

/** Blackler et al. 2018's chair seat height band, 0.43 to 0.457 m. */
const CHAIR: readonly [number, number] = [0.43, 0.457];

const location = {
  file: "src/executable/cases/seatCases.ts",
  line: 8,
  column: 1,
} as const;

type Change = Partial<Record<AutoMovieArchetypeSeat.AuthoredDimension, number>>;

/** A one-place seat with a change laid over its display specimen. */
const single =
  (kind: "dining" | "office" | "armchair" | "stool" | "barStool") =>
  (change: Change = {}) =>
    AutoMovieArchetypeSeat.create({
      location,
      kind,
      ...FURNITURE_INPUTS.seat[kind],
      ...change,
    });

const bench = (change: Change & { places?: number } = {}) =>
  AutoMovieArchetypeSeat.create({
    location,
    kind: "bench",
    ...FURNITURE_INPUTS.seat.bench,
    ...change,
  });

const sofa = (change: Change & { places?: number } = {}) =>
  AutoMovieArchetypeSeat.create({
    location,
    kind: "sofa",
    ...FURNITURE_INPUTS.seat.sofa,
    ...change,
  });

/** A chair no kind names: a dining chair whose sides are panels, on wood. */
const wing = (change: Change = {}) =>
  AutoMovieArchetypeSeat.create({
    location,
    form: {
      ...AutoMovieArchetypeSeat.FORMS.dining,
      name: "wing chair",
      arms: "panels",
    },
    seatHeight: 0.44,
    seatDepth: 0.45,
    seatWidth: 0.5,
    backHeight: 0.6,
    armHeight: 0.24,
    slab: 0.04,
    leg: 0.04,
    panel: 0.03,
    arm: 0.04,
    cornerGap: 0.005,
    gripInset: 0.03,
    gripOffset: 0.1,
    mass: 9,
    ...change,
  });

const highChair = (
  change: Partial<Omit<AutoMovieArchetypeHighChair.IParams, "location">> = {},
) => AutoMovieArchetypeHighChair.create({ location, mass: 3.25, ...change });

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

  "seat-dining-own-sizes": {
    create: () =>
      single("dining")({
        seatHeight: 0.4,
        seatDepth: 0.36,
        seatWidth: 0.38,
        backHeight: 0.35,
        slab: 0.02,
        panel: 0.02,
        leg: 0.03,
        mass: 3.5,
      }),
    promises: [
      RESTING_PROMISE,
      partReaches("leg-front-left", "x", "max", 0.19),
      // The back lies on the whole rear edge of the slab.
      partReaches("back", "y", "min", 0.38),
      partReaches("back", "y", "max", 0.75),
      ...placedAt("back", { x: 0, y: 0.575, z: -0.18 }),
      ...placedAt("grip", { x: 0, y: 0.74, z: -0.19 }),
      MASS_PROMISE,
    ],
  },
  "seat-office-own-sizes": {
    create: () =>
      single("office")({
        seatHeight: 0.5,
        seatDepth: 0.5,
        seatWidth: 0.52,
        backHeight: 0.6,
        slab: 0.06,
        armHeight: 0.24,
        armLength: 0.3,
        base: 0.33,
        recline: 40,
        mass: 18,
      }),
    state: { recline: 40 },
    promises: [
      RESTING_PROMISE,
      standsOnFloor("caster-"),
      partReaches("back-pin", "y", "center", 0.47),
      ...placedAt("leftArm", { x: 0.285, y: 0.74, z: -0.1 }),
      {
        name: "the back leans as far as its author states",
        read: { type: "angle", from: { site: "back", axis: "y" }, to: "z" },
        equals: 40,
        within: 1e-6,
      },
      MASS_PROMISE,
    ],
  },
  "seat-armchair-long-arms": {
    create: () => single("armchair")({ armLength: 0.4, arm: 0.12 }),
    promises: [
      RESTING_PROMISE,
      // From the rear edge at -0.215 m, beside a seat 0.48 m wide.
      partReaches("arm-left", "z", "max", 0.185),
      partReaches("arm-left", "x", "max", 0.36),
      MASS_PROMISE,
    ],
  },
  "seat-by-its-parts": {
    create: () => wing(),
    promises: [
      RESTING_PROMISE,
      standsOnFloor("arm-"),
      partReaches("arm-left", "y", "max", 0.68),
      partReaches("arm-left", "x", "max", 0.29),
      partReaches("back", "y", "max", 1.04),
      ...placedAt("leftArm", { x: 0.27, y: 0.68, z: -0.0675 }),
      MASS_PROMISE,
    ],
  },
  "seat-by-its-parts-on-a-column": {
    create: () =>
      AutoMovieArchetypeSeat.create({
        location,
        form: {
          ...AutoMovieArchetypeSeat.FORMS.office,
          name: "drafting stool",
          pan: "round",
          back: "none",
          arms: "none",
        },
        ...FURNITURE_INPUTS.seat.stool,
        slab: 0.05,
        base: 0.28,
        hub: 0.08,
        column: 0.06,
        spoke: 0.04,
        caster: 0.05,
        casterWidth: 0.024,
        tube: 0.002,
      }),
    promises: [
      RESTING_PROMISE,
      standsOnFloor("caster-"),
      partReaches("seat", "y", "max", 0.45),
      partReaches("seat", "x", "max", 0.16),
      MASS_PROMISE,
    ],
  },
  "seat-sofa-high-feet": {
    create: () => sofa({ places: 3, seatHeight: 0.46, footHeight: 0.15 }),
    promises: [
      RESTING_PROMISE,
      partReaches("seat", "x", "max", 0.825),
      partReaches("board-front", "y", "min", 0.15),
      partReaches("plinth", "y", "min", 0.19),
      partReaches("back", "y", "min", 0.19),
    ],
  },
  "seat-stool-own-sizes": {
    create: () =>
      single("stool")({ seatHeight: 0.62, seatWidth: 0.36, slab: 0.03, leg: 0.03 }),
    promises: [
      RESTING_PROMISE,
      standsOnFloor("leg-"),
      partReaches("seat", "y", "min", 0.59),
      partReaches("seat", "x", "max", 0.18),
      MASS_PROMISE,
    ],
  },
  "seat-bench-fourteen-places": {
    create: () =>
      AutoMovieArchetypeSeat.create({
        location,
        kind: "bench",
        ...FURNITURE_INPUTS.seat.bench,
        places: 14,
      }),
    promises: [
      RESTING_PROMISE,
      {
        name: "a pew seats fourteen side by side",
        read: { type: "size", site: "seat", of: "width" },
        equals: { read: { type: "dimension", id: "seatWidth" }, times: 14 },
        within: 1e-12,
      },
    ],
  },
  ...faultyCases(single("dining"), {
    "seat-dining-thick-legs": [
      { leg: 0.3 },
      "The left and the right legs stand apart.",
    ],
    "seat-dining-footrest": [{ footrestDrop: 0.3 }, OTHER_KIND_REASON],
  }),
  ...faultyCases(single("office"), {
    "seat-office-back-past-level": [
      { recline: 120 },
      "The back leans until it lies level.",
    ],
    "seat-office-hub-in-the-seat": [
      { hub: 0.42 },
      "The column stands between the base and the seat.",
    ],
  }),
  ...faultyCases(single("armchair"), {
    "seat-armchair-arms-past-the-front": [
      { armLength: 0.6 },
      "The arms end before the seat's front edge.",
    ],
  }),
  ...faultyCases(wing, {
    "seat-by-its-parts-with-a-footrest": [
      { footrestDrop: 0.3 },
      OTHER_KIND_REASON,
    ],
  }),
  ...faultyCases(bench, {
    "seat-bench-half-a-place": [{ places: 2.5 }, "Each sitter has a place."],
    "seat-bench-grips-past-each-other": [
      { gripOffset: 0.3 },
      "The front and the rear grips of a side lie apart.",
    ],
  }),
  ...faultyCases(single("barStool"), {
    "seat-bar-stool-footrest-in-the-seat": [
      { footrestDrop: 0.02 },
      "The footrest hangs under the seat.",
    ],
  }),
  ...faultyCases(sofa, {
    "seat-sofa-without-a-plinth": [
      { footHeight: 0.3 },
      "The plinth is hollow between the feet and the seat.",
    ],
  }),

  "high-chair-tray-own-sizes": {
    create: () =>
      highChair({
        tray: true,
        height: 1,
        seatHeight: 0.6,
        seatWidth: 0.3,
        seatDepth: 0.26,
        sideHeight: 0.2,
        trayWidth: 0.45,
        trayDepth: 0.25,
        trayRoom: 0.16,
        mass: 4,
      }),
    promises: [
      standsOnFloor("leg-"),
      partReaches("side-left", "x", "max", 0.17),
      partReaches("back", "y", "max", 1),
      ...placedAt("top", { x: 0, y: 0.815, z: 0.155 }),
      {
        name: "the tray lies on both sides",
        read: { type: "gap", from: ["tray"], to: ["side-left"] },
        equals: 0,
        within: 1e-6,
      },
      MASS_PROMISE,
    ],
  },
  ...faultyCases(highChair, {
    "high-chair-tray-size-without-a-tray": [
      { trayRoom: 0.1 },
      OTHER_KIND_REASON,
    ],
    "high-chair-tray-past-the-sides": [
      { tray: true, trayRoom: 0.25 },
      "The tray lies on the sides before the child.",
    ],
    "high-chair-low-back": [
      { sideHeight: 0.5 },
      "The back stands higher than the sides.",
    ],
  }),
};
