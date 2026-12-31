import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
import { MOTORCYCLE_REFERENCE } from "../../internal/vehicle-structures/MOTORCYCLE_REFERENCE";
import { AutoMovieArchetypeMotorcycle } from "../../templates/vehicles/AutoMovieArchetypeMotorcycle";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MOTORCYCLE_INPUTS } from "./internal/MOTORCYCLE_INPUTS";
import { faultyCases } from "./internal/faultyCases";
import { travelEndState } from "./internal/travelEndState";
import { asPartCase } from "./internal/asPartCase";

type Change = Partial<Record<AutoMovieArchetypeMotorcycle.Dimension, number>>;

/** The published dimensions of a light single, as its author would state them. */
const SPECIMEN = {
  seatHeight: 0.8,
  wheelbase: 1.34,
  width: 0.78,
  wheelDiameter: 0.6,
  frontWheelDiameter: 0.6,
  tyreWidth: 0.13,
  frontTyreWidth: 0.1,
  rake: 25,
  trail: 0.09,
  groundClearance: 0.16,
  mass: 140,
} as const;

const motorcycle = (change: Change = {}): ReturnType<IArchetypeCase["create"]> =>
  asPartCase("case", AutoMovieArchetypeMotorcycle.part({ ...MOTORCYCLE_INPUTS.motorcycle, model: "mt07", ...change }), { seed: 31 });

const scooter = (change: Change = {}): ReturnType<IArchetypeCase["create"]> =>
  asPartCase("case", AutoMovieArchetypeMotorcycle.part({ ...MOTORCYCLE_INPUTS.scooter, ...change }), { seed: 31 });

const specimen = (change: Change = {}): ReturnType<IArchetypeCase["create"]> =>
  AutoMovieArchetypeMotorcycle.part({
    ...MOTORCYCLE_INPUTS.motorcycle, model: "specimen", ...SPECIMEN, ...change,
  });

/** What the fork, the front wheel and the bar turn past. */
const FRAME = {
  motorcycle: ["body", "seat"],
  scooter: ["body", "seat", "shield", "floorboard"],
} as const;

/** The turned fork keeps off the frame, and the bar's inner end comes back. */
const turned = (kind: AutoMovieArchetypeMotorcycle.Kind, side: 1 | -1): IArchetypePromise[] => [
  {
    name: "the front wheel and fork turn free of the frame",
    read: {
      type: "gap",
      from: ["wheel-front", "front-axle", "fork-left", "fork-right"],
      to: [...FRAME[kind]],
    },
    least: 0.005,
  },
  {
    name: "the handlebar turns with the wheel",
    read: {
      type: "distance",
      from: { site: side > 0 ? "leftGrip" : "rightGrip" },
      to: { site: side > 0 ? "rightGrip" : "leftGrip" },
      along: "z",
    },
    least: 0.3,
  },
];

/** The tyres, as wide and as large as the model says. */
const TYRES: readonly IArchetypePromise[] = (
  [
    ["wheel-front", "x", "frontTyreWidth"],
    ["wheel-rear", "x", "tyreWidth"],
    ["wheel-front", "y", "frontWheelDiameter"],
    ["wheel-rear", "y", "wheelDiameter"],
  ] as const
).map(([part, along, id]) => ({
  name: `${part} has its ${id}`,
  read: { type: "extent", along, parts: [part] },
  equals: { read: { type: "dimension", id } },
}));

/** Each machine at rest and at both steering locks, a specimen, and what leaves a part no room. */
export const motorcycleCases: Readonly<Record<string, IArchetypeCase>> = {
  "motorcycle-pcx125": {
    create: () => scooter(),
    promises: [
      ...TYRES,
      {
        name: "the floorboard lies ahead of the seat",
        read: {
          type: "distance",
          from: { site: "seat" },
          to: { site: "leftFloorboard" },
          along: "z",
        },
        least: 0,
      },
      {
        name: "the left floorboard is on the model's left side",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "leftFloorboard" },
          along: "x",
        },
        least: 0,
      },
      {
        name: "the right floorboard is on the model's right side",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "rightFloorboard" },
          along: "x",
        },
        most: 0,
      },
    ],
  },
  "motorcycle-mt07": {
    create: () => motorcycle(),
    promises: [
      ...TYRES,
      {
        name: "one looks through the front wheel between its hub and its 17 in rim",
        read: { type: "gap", from: ["wheel-front-hub"], to: ["wheel-front-rim"] },
        equals: (17 * AutoMovieArchetypeUnits.INCH) / 2 - MOTORCYCLE_REFERENCE.both.rimDepth! - 0.05,
        within: 2e-3,
      },
    ],
  },
  "motorcycle-specimen": {
    create: () => specimen(),
    promises: [
      ...TYRES,
      {
        name: "the body hangs its ground clearance above the ground",
        read: { type: "distance", from: { at: {} }, to: { parts: ["body"], align: { y: "min" } }, along: "y" },
        equals: { read: { type: "dimension", id: "groundClearance" } },
      },
    ],
  },
  ...Object.fromEntries(
    ([["motorcycle", motorcycle], ["scooter", scooter]] as const).flatMap(([kind, create]) =>
      ([["left", "travel", 1], ["right", "reverse", -1]] as const).map(
        ([side, end, sign]): [string, IArchetypeCase] => [
          `motorcycle-${kind}-full-lock-${side}`,
          { create: () => create(), state: travelEndState("steering", end), promises: turned(kind, sign) },
        ],
      ),
    ),
  ),
  "motorcycle-on-a-floorboard": {
    create: () => {
      const { pegRadius: _pegRadius, ...frame } = MOTORCYCLE_INPUTS.motorcycle;
      return asPartCase("case", AutoMovieArchetypeMotorcycle.part({ ...frame, model: "mt07", feet: "board" }), { seed: 31 });
    },
    promises: [
      ...TYRES,
      {
        name: "the floorboard is as wide as its size",
        read: { type: "extent", along: "x", parts: ["floorboard"] },
        equals: { read: { type: "dimension", id: "boardWidth" } },
      },
    ],
  },
  "motorcycle-scooter-on-pegs": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeMotorcycle.part({ ...MOTORCYCLE_INPUTS.scooter, feet: "pegs", pegRadius: 0.012 }), { seed: 31 }),
    promises: [
      ...TYRES,
      {
        name: "the left peg stands out to the model's left",
        read: { type: "distance", from: { at: {} }, to: { site: "leftFootrest" }, along: "x" },
        least: 0.1,
      },
    ],
  },
  "motorcycle-scooter-on-pegs-full-lock": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeMotorcycle.part(
        { ...MOTORCYCLE_INPUTS.scooter, feet: "pegs", pegRadius: 0.012, steeringLock: 10 }), { seed: 31 }),
    state: travelEndState("steering"),
    promises: [
      {
        name: "the front wheel and fork turn free of the body",
        read: {
          type: "gap",
          from: ["wheel-front", "front-axle", "fork-left", "fork-right"],
          to: ["body", "seat"],
        },
        least: 0.005,
      },
    ],
  },
  "motorcycle-lamp-clear-of-the-stem": {
    create: () => scooter(),
    promises: [
      {
        name: "the head lamp stays behind the steering stem",
        read: { type: "gap", from: ["headlamp-shell", "headlamp"], to: ["stem-lower"] },
        least: 0.002,
      },
    ],
  },
  ...faultyCases(motorcycle, {
    "motorcycle-pegs-below-its-body": [
      { footrestHeight: 0.15 },
      "The pegs stand no lower than the body they are fixed to.",
    ],
    "motorcycle-narrower-than-its-tyre": [
      { bodyWidth: 0.2 },
      "The swingarm passes beside the rear tyre and meets the body.",
    ],
    "motorcycle-pegs-without-length": [{ pegLength: 0.05 }, "A peg is long enough for a sole."],
  }),
  ...faultyCases(scooter, {
    "scooter-without-a-footwell": [
      { pedestal: 0.5 },
      "The floorboard has room for the feet between the pedestal and the shield.",
    ],
    "scooter-board-below-its-clearance": [
      { footrestHeight: 0.14 },
      "The floorboard lies no lower than the machine's ground clearance.",
    ],
  }),
  ...faultyCases(specimen, {
    "motorcycle-specimen-hung-at-its-seat": [
      { groundClearance: 0.75, footrestHeight: 0.8 },
      "The body stands between the ground clearance and the seat.",
    ],
    "motorcycle-specimen-with-rims-as-large-as-its-tyres": [
      { rimDiameter: 0.6 },
      "The rear tyre stands out over its rim.",
    ],
    "motorcycle-specimen-without-a-rake":[{ rake: undefined }, "Supply the required measurement"],
  }),
};
