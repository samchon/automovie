import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentRide } from "../../environments/AutoMovieArchetypeEnvironmentRide";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { AXLE } from "../vehicle-structures/AXLE";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { COASTER_CAR_REFERENCE } from "./COASTER_CAR_REFERENCE";
import { COASTER_CAR_UNITS } from "./COASTER_CAR_UNITS";

type Dimension = AutoMovieArchetypeEnvironmentRide.CarDimension;
type Form = Pick<
  IAutoMovieModelDeclaration<AutoMovieArchetypeEnvironmentRide.CarAffordance, Dimension>,
  "parts" | "joints" | "sites" | "relations"
>;

const SHELL = {
  color: "#a52026",
  roughness: 0.45,
  density: MATERIAL_DENSITIES.epoxyGlassFibre,
} as const;
const UPHOLSTERY = {
  color: "#393b43",
  roughness: 0.87,
  density: MATERIAL_DENSITIES.foamRubber,
} as const;
const STEEL = { color: "#8a8d91", density: MATERIAL_DENSITIES.steel } as const;

/** Authored thicknesses of the floor, a panel and the seat's back, metres. */
const SHEET = { floor: 0.11, panel: 0.05, back: 0.13, front: 0.2 } as const;

/** How far behind the car's middle the seat's stands and ahead of it the way in's, authored, metres. */
const PLACES = { seat: 0.2, boarding: 0.16 } as const;

/** Authored clearances under the chassis and beside each wheel, metres. */
const CLEAR = { ground: 0.03, wheel: 0.01 } as const;

/** Authored width of the threshold a foot steps on, metres. */
const STEP: number = 0.2;

/** Authored radius of an axle and of a lap bar, metres. */
const BAR: number = 0.02;

/**
 * Where a lap bar's arms turn, authored: their distance beside the seat and ahead
 * of its front edge, and how far they lean back to the rider, metres.
 */
const LAP = { beside: 0.03, ahead: 0.32, over: 0.05 } as const;

const DRAW: Omit<IAutoMovieModelDraw<Dimension>, "fixed"> = {
  family: "coaster-car",
  units: COASTER_CAR_UNITS,
  constraints: [
    {
      terms: { floorHeight: 1, wheelDiameter: -1 },
      minimum: SHEET.floor + 0.005,
      reason: "The wheels turn under the floor.",
    },
    {
      terms: { width: 0.5, seatWidth: -0.5, seatAside: -1 },
      minimum: SHEET.panel,
      reason: "The seat stands inside the far side's panel.",
    },
    {
      terms: { width: 0.5, seatWidth: -0.5, seatAside: 1 },
      minimum: STEP,
      reason: "A foot steps in between the seat and the threshold's edge.",
    },
    {
      terms: { length: 0.5, boardingDepth: -0.5 },
      minimum: SHEET.front + PLACES.boarding,
      reason: "The way in ends behind the car's front.",
    },
    {
      terms: { length: 0.5, seatDepth: -0.5 },
      minimum: PLACES.seat + SHEET.back / 2,
      reason: "The seat's back stands on the floor's length.",
    },
  ],
  limits: {
    seatAside: {
      required: true,
      minimum: 0,
      maximum: null,
      unit: "m",
      source: "The seat stands in the middle or away from the threshold.",
    },
  },
};

/**
 * A single-seat amusement ride car: a chassis on four wheels under a floor, a seat
 * with a back, a panel round its front and its far side, and a lap bar where its
 * author asks for one.
 */
export function coasterCarEnvironmentRideArchetype(
  location: IAutoMovieCompilerLocation,
  id: string | undefined,
  car: AutoMovieArchetypeEnvironmentRide.ICar,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeEnvironmentRide.CarAffordance,
  Dimension
> {
  const width = quantity<Dimension>("width");
  const length = quantity<Dimension>("length");
  const floorHeight = quantity<Dimension>("floorHeight");
  const seatWidth = quantity<Dimension>("seatWidth");
  const seatDepth = quantity<Dimension>("seatDepth");
  const panel = quantity<Dimension>("panelHeight");
  const wheelWidth = quantity<Dimension>("wheelWidth");
  const radius = scaled(0.5, quantity<Dimension>("wheelDiameter"));
  const { parts, connections } = declareBoxes<Dimension>([
    {
      // Between the wheels, up to the floor's underside.
      id: "base",
      size: [
        difference(width, scaled(2, sum(wheelWidth, CLEAR.wheel))),
        difference(floorHeight, SHEET.floor + CLEAR.ground),
        length,
      ],
      on: { part: null, offset: { y: CLEAR.ground } },
      by: { y: "min" },
      ...SHELL,
    },
    {
      id: "floor",
      size: [width, SHEET.floor, length],
      on: { part: null, offset: { y: floorHeight } },
      by: { y: "max" },
      ...SHELL,
    },
    {
      // A bench standing on the floor.
      id: "seat",
      size: [seatWidth, quantity("seatHeight"), seatDepth],
      on: {
        part: "floor",
        align: { y: "max" },
        offset: { x: scaled(-1, quantity<Dimension>("seatAside")), z: -PLACES.seat },
      },
      by: { y: "min" },
      ...UPHOLSTERY,
    },
    {
      id: "back",
      size: [seatWidth, quantity("backHeight"), SHEET.back],
      on: { part: "seat", align: { y: "max", z: "min" } },
      by: { y: "min" },
      ...UPHOLSTERY,
    },
    {
      id: "front",
      size: [width, panel, SHEET.front],
      on: { part: "floor", align: { y: "max", z: "max" } },
      by: { y: "min", z: "max" },
      ...SHELL,
    },
    {
      // Along the side away from the threshold, back from the front.
      id: "side",
      size: [SHEET.panel, panel, difference(length, SHEET.front)],
      on: { part: "floor", align: { x: "min", y: "max", z: "min" } },
      by: { x: "min", y: "min", z: "min" },
      ...SHELL,
    },
  ]);
  const wheels = WHEELS.map(({ id: name, across, along }) => ({
    id: name,
    at: {
      part: null,
      offset: {
        x: scaled<Dimension>(across / 2, difference(width, wheelWidth)),
        y: radius,
        z: scaled<Dimension>(along * 0.32, length),
      },
      ...AXLE,
    },
  }));
  const restraint: Form | undefined = car.restraint === true ? declareLapBar() : undefined;
  return {
    type: "model",
    location,
    id: id ?? "coaster-car",
    name: "Scenic coaster car",
    draw: withReference<Dimension>({ ...DRAW, fixed: car }, COASTER_CAR_REFERENCE),
    parts: [
      ...parts,
      ...wheels.map(({ id: name }) => ({
        id: name,
        color: "#24262a",
        density: MATERIAL_DENSITIES.nylon,
        shape: { type: "cylinder" as const, radius, height: wheelWidth },
      })),
      ...declareBars<Dimension>(
        (["front", "rear"] as const).map((end) => ({
          id: `axle-${end}`,
          radius: BAR,
          from: { part: `wheel-${end}-right` },
          to: { part: `wheel-${end}-left` },
          ...STEEL,
        })),
      ),
      ...(restraint?.parts ?? []),
    ],
    connections: [
      ...connections,
      ...wheels.map(({ id: name, at }) => ({ parent: at, child: { part: name } })),
    ],
    joints: restraint?.joints,
    relations: restraint?.relations,
    sites: [
      {
        id: "seat",
        kind: "seat",
        at: { part: "seat", align: { y: "max", z: "max" } },
        width: seatWidth,
        depth: seatDepth,
        back: quantity("backHeight"),
      },
      {
        // The threshold's outer edge is the floor's own.
        id: "boarding",
        kind: "surface",
        at: {
          part: "floor",
          align: { x: "max", y: "max" },
          offset: { x: -STEP / 2, z: PLACES.boarding },
        },
        width: STEP,
        depth: quantity("boardingDepth"),
      },
      ...(restraint?.sites ?? []),
    ],
    physics:
      car.mass === undefined ? null : { mass: car.mass, material: "composite" },
  };
}

/** The four wheels, by the sign of their place across and along the car. */
const WHEELS = [
  { id: "wheel-front-left", across: 1, along: 1 },
  { id: "wheel-front-right", across: -1, along: 1 },
  { id: "wheel-rear-left", across: 1, along: -1 },
  { id: "wheel-rear-right", across: -1, along: -1 },
] as const;

/**
 * Two arms from the floor beside the seat to a bar across the rider's lap, which
 * turn forward about their feet until the bar stands over the car's front.
 */
function declareLapBar(): Form {
  const floor = quantity<Dimension>("floorHeight");
  const aside = scaled(-1, quantity<Dimension>("seatAside"));
  const lap = sum(floor, sum(quantity<Dimension>("seatHeight"), quantity<Dimension>("lapHeight")));
  const beside = sum(scaled(0.5, quantity<Dimension>("seatWidth")), LAP.beside);
  const front = difference(scaled(0.5, quantity<Dimension>("seatDepth")), PLACES.seat);
  const sides = [
    { side: "left", sign: 1 },
    { side: "right", sign: -1 },
  ] as const;
  return {
    parts: declareBars<Dimension>([
      ...sides.map(({ side, sign }) => ({
        id: `restraint-${side}`,
        radius: BAR,
        from: {
          part: null,
          offset: {
            x: sum<Dimension>(aside, scaled(sign, beside)),
            y: sum<Dimension>(floor, BAR),
            z: sum<Dimension>(front, LAP.ahead),
          },
        },
        to: {
          part: null,
          offset: {
            x: sum<Dimension>(aside, scaled(sign, beside)),
            y: lap,
            z: difference<Dimension>(front, LAP.over),
          },
        },
        ...STEEL,
      })),
      {
        id: "restraint-bar",
        radius: BAR,
        from: { part: "restraint-right", align: { y: "max" } },
        to: { part: "restraint-left", align: { y: "max" } },
        ...UPHOLSTERY,
      },
    ]),
    joints: [
      {
        id: "restraint",
        kind: "hinge",
        at: { part: "restraint-left", align: { y: "min" }, ...AXLE },
        carries: ["restraint-left", "restraint-right", "restraint-bar"],
        travel: 60,
        rides: null,
      },
    ],
    relations: [
      {
        type: "apart",
        things: ["restraint-left", "restraint-right", "restraint-bar"],
        from: ["front", "seat", "back", "side"],
      },
    ],
    sites: [
      {
        id: "restraintBar",
        kind: "bar",
        symmetry: "round",
        at: { part: "restraint-bar", axes: "model" },
        grip: "power",
        aperture: 2 * BAR,
        length: quantity("seatWidth"),
      },
    ],
  };
}
