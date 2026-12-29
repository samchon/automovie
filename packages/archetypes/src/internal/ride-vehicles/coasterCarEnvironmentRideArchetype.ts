import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeCoasterCar } from "../../models/vehicles/land/AutoMovieArchetypeCoasterCar";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { sitting } from "../contact-surfaces/sitting";
import { touching } from "../contact-surfaces/touching";
import { releaseChannel } from "../rig-ties/releaseChannel";
import { shutUntilAny } from "../rig-ties/shutUntilAny";
import { AXLE } from "../vehicle-structures/AXLE";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { COASTER_CAR_BUILD } from "./COASTER_CAR_BUILD";
import { COASTER_CAR_COLORS } from "./COASTER_CAR_COLORS";
import { COASTER_CAR_REFERENCE } from "./COASTER_CAR_REFERENCE";
import { COASTER_CAR_UNITS } from "./COASTER_CAR_UNITS";

/**
 * A single-seat amusement ride car: a chassis on four wheels under a floor, a seat
 * with a back, a panel round its front and its far side, and a lap bar where its
 * author asks for one.
 */
export function coasterCarEnvironmentRideArchetype(
  location: IAutoMovieCompilerLocation | undefined,
  id: string | undefined,
  car: AutoMovieArchetypeCoasterCar.ICar,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCoasterCar.CarAffordance,
  Dimension
> {
  const { mass, restraint: held, build: made, colors: painted, ...fixed } = car;
  const build = { ...COASTER_CAR_BUILD, ...made };
  const colors = { ...COASTER_CAR_COLORS, ...painted };
  const looks = looksOf(colors);
  const { shell, upholstery, steel } = looks;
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
        difference(width, scaled(2, sum(wheelWidth, build.wheelRoom.beside))),
        difference(floorHeight, build.floor + build.ground),
        length,
      ],
      on: { part: null, offset: { y: build.ground } },
      by: { y: "min" },
      ...shell,
    },
    {
      id: "floor",
      size: [width, build.floor, length],
      on: { part: null, offset: { y: floorHeight } },
      by: { y: "max" },
      ...shell,
    },
    {
      // A bench standing on the floor.
      id: "seat",
      size: [seatWidth, quantity("seatHeight"), seatDepth],
      on: {
        part: "floor",
        align: { y: "max" },
        offset: { x: scaled(-1, quantity<Dimension>("seatAside")), z: -build.seatBehind },
      },
      by: { y: "min" },
      ...upholstery,
    },
    {
      id: "back",
      size: [seatWidth, quantity("backHeight"), build.back],
      on: { part: "seat", align: { y: "max", z: "min" } },
      by: { y: "min" },
      ...upholstery,
    },
    {
      id: "front",
      size: [width, panel, build.front],
      on: { part: "floor", align: { y: "max", z: "max" } },
      by: { y: "min", z: "max" },
      ...shell,
    },
    {
      // Along the side away from the threshold, back from the front.
      id: "side",
      size: [build.panel, panel, difference(length, build.front)],
      on: { part: "floor", align: { x: "min", y: "max", z: "min" } },
      by: { x: "min", y: "min", z: "min" },
      ...shell,
    },
  ]);
  const wheels = WHEELS.map(({ id: name, across, along }) => ({
    id: name,
    at: {
      part: null,
      offset: {
        x: scaled<Dimension>(across / 2, difference(width, wheelWidth)),
        y: radius,
        z: scaled<Dimension>((along * build.wheelbase) / 2, length),
      },
      ...AXLE,
    },
  }));
  const restraint: Form | undefined =
    held === true ? declareLapBar(build, looks) : undefined;
  return {
    type: "model",
    location,
    id: id ?? "coaster-car",
    name: "Scenic coaster car",
    draw: withReference<Dimension>(
      { ...drawOf(build), fixed },
      COASTER_CAR_REFERENCE,
    ),
    parts: [
      ...parts,
      ...wheels.map(({ id: name }) => ({
        id: name,
        color: colors.wheels,
        density: MATERIAL_DENSITIES.nylon,
        shape: { type: "cylinder" as const, radius, height: wheelWidth },
      })),
      ...declareBars<Dimension>(
        (["front", "rear"] as const).map((end) => ({
          id: `axle-${end}`,
          radius: build.bar,
          from: { part: `wheel-${end}-right` },
          to: { part: `wheel-${end}-left` },
          ...steel,
        })),
      ),
      ...(restraint?.parts ?? []),
    ],
    fits: [
      {
        parts: ["base", "axle-front", "axle-rear"],
        depth: scaled(0.5, difference(floorHeight, build.floor + build.ground)),
      },
      ...(["front", "rear"] as const).map((end) => ({
        parts: [`axle-${end}`, `wheel-${end}-left`, `wheel-${end}-right`],
        depth: scaled(0.5, wheelWidth),
      })),
      ...(held === true
        ? [
            {
              parts: ["restraint-left", "restraint-right", "restraint-bar"],
              depth: build.bar,
            },
          ]
        : []),
    ],
    connections: [
      ...connections,
      ...wheels.map(({ id: name, at }) => ({ parent: at, child: { part: name } })),
    ],
    joints: restraint?.joints,
    relations: restraint?.relations,
    rig: restraint?.rig,
    sites: touching([
      {
        id: "running",
        at: { part: "base", align: { y: "min" }, offset: { y: -build.ground } },
        surface: { type: "point" },
      },
      sitting({
        id: "seat",
        at: { part: "seat", align: { y: "max", z: "max" } },
        width: seatWidth,
        depth: seatDepth,
      }),
      {
        // The threshold's outer edge is the floor's own.
        id: "boarding",
        at: {
          part: "floor",
          align: { x: "max", y: "max" },
          offset: { x: -build.threshold / 2, z: build.boardingAhead },
        },
        width: build.threshold,
        depth: quantity("boardingDepth"),
      },
      ...(restraint?.sites ?? []),
    ]),
    physics: mass === undefined ? null : { mass, material: "composite" },
  };
}
type Dimension = AutoMovieArchetypeCoasterCar.CarDimension;

type Form = Pick<
  IAutoMovieModelDeclaration<AutoMovieArchetypeCoasterCar.CarAffordance, Dimension>,
  "parts" | "joints" | "sites" | "relations" | "rig"
>;

/** What a car's shell, its upholstery and its steel look like and weigh. */
const looksOf = (
  colors: Readonly<Record<AutoMovieArchetypeCoasterCar.CarColored, string>>,
) =>
  ({
    shell: {
      color: colors.shell,
      roughness: 0.45,
      density: MATERIAL_DENSITIES.epoxyGlassFibre,
    },
    upholstery: {
      color: colors.upholstery,
      roughness: 0.87,
      density: MATERIAL_DENSITIES.foamRubber,
    },
    steel: { color: colors.steel, density: MATERIAL_DENSITIES.steel },
  }) as const;

/** The room that a car's wheels, its seat and its way in leave one another. */
const drawOf = (
  build: AutoMovieArchetypeCoasterCar.ICarBuild,
): Omit<IAutoMovieModelDraw<Dimension>, "fixed"> => ({
  family: "coaster-car",
  units: COASTER_CAR_UNITS,
  constraints: [
    {
      terms: { floorHeight: 1, wheelDiameter: -1 },
      minimum: build.floor + build.wheelRoom.above,
      reason: "The wheels turn under the floor.",
    },
    {
      terms: { width: 0.5, seatWidth: -0.5, seatAside: -1 },
      minimum: build.panel,
      reason: "The seat stands inside the far side's panel.",
    },
    {
      terms: { width: 0.5, seatWidth: -0.5, seatAside: 1 },
      minimum: build.threshold,
      reason: "A foot steps in between the seat and the threshold's edge.",
    },
    {
      terms: { length: 0.5, boardingDepth: -0.5 },
      minimum: build.front + build.boardingAhead,
      reason: "The way in ends behind the car's front.",
    },
    {
      terms: { length: 0.5, seatDepth: -0.5 },
      minimum: build.seatBehind + build.back / 2,
      reason: "The seat's back stands on the floor's length.",
    },
  ],
  limits: {
    seatAside: {
      required: true,
      minimum: null,
      maximum: null,
      unit: "m",
      source: "The seat stands on either side of the car's middle.",
    },
  },
});

/** The four wheels, by the sign of their place across and along the car. */
const WHEELS = [
  { id: "wheel-front-left", across: 1, along: 1 },
  { id: "wheel-front-right", across: -1, along: 1 },
  { id: "wheel-rear-left", across: 1, along: -1 },
  { id: "wheel-rear-right", across: -1, along: -1 },
] as const;

/**
 * Two arms from the floor beside the seat to a bar across the rider's lap, which
 * turn forward about their feet until the bar stands over the car's front. It is
 * caught over the lap until the ride's operator releases it.
 */
function declareLapBar(
  build: AutoMovieArchetypeCoasterCar.ICarBuild,
  { upholstery, steel }: ReturnType<typeof looksOf>,
): Form {
  const { bar, lap: arms } = build;
  const floor = quantity<Dimension>("floorHeight");
  const aside = scaled(-1, quantity<Dimension>("seatAside"));
  const lap = sum(
    floor,
    sum(quantity<Dimension>("seatHeight"), quantity<Dimension>("lapHeight")),
  );
  const beside = sum(
    scaled(0.5, quantity<Dimension>("seatWidth")),
    arms.beside,
  );
  const front = difference(
    scaled(0.5, quantity<Dimension>("seatDepth")),
    build.seatBehind,
  );
  const sides = [
    { side: "left", sign: 1 },
    { side: "right", sign: -1 },
  ] as const;
  return {
    parts: declareBars<Dimension>([
      ...sides.map(({ side, sign }) => ({
        id: `restraint-${side}`,
        radius: bar,
        from: {
          part: null,
          offset: {
            x: sum<Dimension>(aside, scaled(sign, beside)),
            y: sum<Dimension>(floor, bar),
            z: sum<Dimension>(front, arms.ahead),
          },
        },
        to: {
          part: null,
          offset: {
            x: sum<Dimension>(aside, scaled(sign, beside)),
            y: lap,
            z: difference<Dimension>(front, arms.over),
          },
        },
        ...steel,
      })),
      {
        id: "restraint-bar",
        radius: bar,
        from: { part: "restraint-right", align: { y: "max" } },
        to: { part: "restraint-left", align: { y: "max" } },
        ...upholstery,
      },
    ]),
    joints: [
      {
        id: "restraint",
        kind: "hinge",
        at: { part: "restraint-left", align: { y: "min" }, ...AXLE },
        carries: ["restraint-left", "restraint-right", "restraint-bar"],
        travel: arms.turn,
        rides: null,
      },
    ],
    rig: {
      channels: [releaseChannel("restraintRelease")],
      couplings: [
        shutUntilAny<Dimension>("restraint", [{ by: "restraintRelease" }]),
      ],
    },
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
        symmetry: "round",
        at: { part: "restraint-bar", axes: "model" },
        aperture: 2 * bar,
        length: quantity("seatWidth"),
      },
    ],
  };
}
