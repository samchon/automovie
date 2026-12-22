import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeMotorcycle } from "../../models/vehicles/land/AutoMovieArchetypeMotorcycle";
import type { IBarRow } from "./IBarRow";
import type { IBoxRow } from "./IBoxRow";
import { MOTORCYCLE_LEAN } from "./MOTORCYCLE_LEAN";
import { MOTORCYCLE_MODELS } from "./MOTORCYCLE_MODELS";
import { MOTORCYCLE_UNITS } from "./MOTORCYCLE_UNITS";
import { UPRIGHT } from "./UPRIGHT";
import { declareBars } from "./declareBars";
import { declareBoxes } from "./declareBoxes";

type Dimension = AutoMovieArchetypeMotorcycle.Dimension;
type Bar = IAutoMovieModelDeclaration.IBind<IBarRow, Dimension>;
type Box = IAutoMovieModelDeclaration.IBind<IBoxRow, Dimension>;

const LENGTH = {
  required: true, minimum: 0, maximum: null, open: "minimum",
  unit: "m", source: "Positive rider contact and frame dimensions.",
} as const;

/** Authored gap between the frame and either tyre's tangent, metres. */
const TYRE_CLEARANCE: number = 0.02;

/** Authored thickness of the seat, metres. */
const SEAT: number = 0.06;

/** Authored thickness of a scooter's floorboard, metres. */
const BOARD: number = 0.03;

/** Declare the selected vehicle and its rider contacts. */
export function createMotorcycleArchetype(
  params: AutoMovieArchetypeMotorcycle.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMotorcycle.Affordance,
  AutoMovieArchetypeMotorcycle.Dimension
> {
  const { kind, id, location, model, ...fixed } = params;
  const scooter = kind === "scooter";
  const draw: IAutoMovieModelDraw<Dimension> = {
    family: "motorcycle",
    units: MOTORCYCLE_UNITS,
    seed,
    fixed,
    limits: {
      gripDiameter: LENGTH, footrestHeight: LENGTH,
      seatWidth: LENGTH, seatDepth: LENGTH, forkRise: LENGTH, forkBack: LENGTH,
      ...(scooter ? {} : { pegRadius: LENGTH }),
    },
    choices: {
      kind: {
        value: kind,
        options: {
          motorcycle: {
            choices: { model: { value: model, options: {
              cb500Hornet: { figures: MOTORCYCLE_MODELS.motorcycle.cb500Hornet! },
              mt07: { figures: MOTORCYCLE_MODELS.motorcycle.mt07! },
            } } },
          },
          scooter: {
            choices: { model: { value: model, options: {
              pcx125: { figures: MOTORCYCLE_MODELS.scooter.pcx125! },
            } } },
          },
        },
      },
    },
  };
  const wheelbase = { dimension: "wheelbase" } as const;
  const seatHeight = { dimension: "seatHeight" } as const;
  const peg = { dimension: "pegRadius" } as const;
  const rearRadius = { operator: "*", left: 0.5, right: { dimension: "wheelDiameter" } } as const;
  const seatStation = { operator: "*", left: -0.175, right: wheelbase } as const;
  // The frame ends inside both tyre tangents. The board and shield share
  // the available span between the seat pedestal and the front tyre.
  const frontRadius = { operator: "*", left: 0.5, right: { dimension: "frontWheelDiameter" } } as const;
  const axle = { operator: "*", left: 0.5, right: wheelbase } as const;
  const rearAxle = { operator: "*", left: -0.5, right: wheelbase } as const;
  const footrestHeight = { dimension: "footrestHeight" } as const;
  const gripDiameter = { dimension: "gripDiameter" } as const;
  const seatWidth = { dimension: "seatWidth" } as const;
  const seatDepth = { dimension: "seatDepth" } as const;
  const rear = {
    operator: "+", left: rearAxle, right: { operator: "+", left: rearRadius, right: TYRE_CLEARANCE },
  } as const;
  const frontLimit = {
    operator: "-", left: axle, right: { operator: "+", left: frontRadius, right: TYRE_CLEARANCE },
  } as const;
  const front = scooter
    ? { operator: "+", left: seatStation, right: 0.25 } as const
    : frontLimit;
  const boardDepth = {
    operator: "-", left: { operator: "-", left: frontLimit, right: front }, right: 0.04,
  } as const;
  // A scooter's body stands on its floorboard's underside. A motorcycle's hangs
  // no lower than its pegs and no higher than its rear axle, so neither the pegs
  // nor the swingarm leave it.
  const under = scooter ? { operator: "-", left: footrestHeight, right: BOARD } as const : {
    operator: "min", left: rearRadius, right: {
      operator: "-", left: footrestHeight, right: { operator: "*", left: 2, right: peg },
    },
  } as const;
  const bodyHeight = { operator: "-", left: seatHeight, right: under } as const;
  const handle = { operator: "+", left: seatHeight, right: { dimension: "forkRise" } } as const;
  const reach = { operator: "-", left: axle, right: { dimension: "forkBack" } } as const;
  const halfbar = { operator: "*", left: 0.5, right: { dimension: "width" } } as const;
  const pegHeight = { operator: "-", left: footrestHeight, right: peg } as const;
  const pegStation = { operator: "+", left: seatStation, right: 0.05 } as const;
  const sides = [
    { side: "left", sign: 1, end: "max" },
    { side: "right", sign: -1, end: "min" },
  ] as const;

  // The front axle's place, the handlebar's height and station and half-width,
  // and the pegs' height and station.
  const bars: Bar[] = [
    ...(
      [
        ["wheel-front", frontRadius, axle],
        [
          "wheel-rear",
          rearRadius,
          rearAxle,
        ],
      ] as const
    ).map(
      ([wheel, radius, z]): Bar => ({
        id: wheel,
        radius,
        from: { part: null, offset: { x: -0.05, y: radius, z } },
        to: { part: null, offset: { x: 0.05, y: radius, z } },
        color: "#22262b",
        surface: "rubber",
      }),
    ),
    // Two legs straddle the tyre. Each end seats on a transverse axle.
    ...(["front", "rear"] as const).flatMap((end): Bar[] => [
      {
        id: `${end}-axle`,
        radius: 0.012,
        from: { part: `wheel-${end}`, axes: "model", offset: { x: -0.09 } },
        to: { part: `wheel-${end}`, axes: "model", offset: { x: 0.09 } },
        color: "#8a8d91",
      },
      ...sides.map(({ side, sign }): Bar => ({
        id: `${end === "front" ? "fork" : "swingarm"}-${side}`,
        radius: 0.018,
        from: { part: `${end}-axle`, axes: "model", offset: { x: sign * 0.08 } },
        to: end === "front"
          ? { part: "handlebar", axes: "model", offset: { x: sign * 0.08 } }
          : { part: "body", align: { z: "min" }, offset: { x: sign * 0.08 } },
        color: "#8a8d91",
      })),
    ]),
    {
      id: "head-tube",
      radius: 0.025,
      from: { part: scooter ? "shield" : "body", align: { y: "max", z: "max" } },
      to: { part: "handlebar" },
      color: "#a33a2c",
    },
    {
      id: "handlebar",
      radius: { operator: "*", left: 0.5, right: gripDiameter },
      from: {
        part: null,
        offset: { x: { operator: "*", left: -1, right: halfbar }, y: handle, z: reach },
      },
      to: { part: null, offset: { x: halfbar, y: handle, z: reach } },
      color: "#55595f",
    },
    ...(scooter
      ? []
      : sides.map(
          ({ side, sign }): Bar => ({
            id: `peg-${side}`,
            radius: peg,
            from: {
              part: null,
              offset: { x: sign * 0.15, y: pegHeight, z: pegStation },
            },
            to: {
              part: null,
              offset: { x: sign * 0.3, y: pegHeight, z: pegStation },
            },
            color: "#55595f",
          }),
        )),
  ];
  const boxes: Box[] = [
    {
      id: "seat",
      size: [seatWidth, SEAT, seatDepth],
      on: { part: null, offset: { y: seatHeight, z: seatStation } },
      by: { y: "max" },
      color: "#22262b",
    },
    {
      id: "body",
      size: [0.3, { operator: "-", left: bodyHeight, right: SEAT }, { operator: "-", left: front, right: rear }],
      on: { part: null, offset: { y: under, z: rear } },
      by: { y: "min", z: "min" },
      color: "#a33a2c",
    },
    ...(scooter
      ? ([
          {
            id: "floorboard",
            size: [0.4, BOARD, boardDepth],
            on: {
              part: null,
              offset: { y: footrestHeight, z: front },
            },
            by: { y: "max", z: "min" },
            color: "#55595f",
          },
          // The front shield's thickness and height are picture only.
          {
            id: "shield",
            size: [0.4, { operator: "+", left: bodyHeight, right: 0.1 }, 0.04],
            on: { part: "floorboard", align: { y: "min", z: "max" } },
            by: { y: "min", z: "min" },
            color: "#a33a2c",
          },
        ] satisfies Box[])
      : []),
  ];
  const placed = declareBoxes<Dimension>(boxes);
  return {
    id: id ?? "motorcycle",
    type: "model",
    location,
    name: kind,
    draw,
    runningGear: {
      type: "two-wheel",
      wheelbase,
      rear: axle,
      lean: MOTORCYCLE_LEAN,
      wheels: [],
    },
    parts: [...declareBars<Dimension>(bars), ...placed.parts],
    connections: placed.connections,
    joints: scooter
      ? [
          {
            id: "floorboard",
            kind: "pedal",
            at: { part: "floorboard", align: { y: "max" } },
            width: 0.4,
            depth: boardDepth,
            carries: [],
          },
        ]
      : sides.map(({ side, sign }) => ({
          id: `${side}Footrest` as const,
          kind: "pedal",
          at: {
            part: `peg-${side}`,
            offset: { x: sign * 0.025, y: peg },
            ...UPRIGHT,
          },
          width: 0.1,
          depth: 0.03,
          carries: [],
        })),
    sites: [
      {
        id: "seat",
        kind: "seat",
        at: { part: "seat", align: { y: "max", z: "max" } },
        depth: seatDepth,
        width: seatWidth,
        // A scooter is sat on with the legs ahead on its floorboard.
        astride: !scooter,
        footrests: scooter
          ? { left: "leftFloorboard", right: "rightFloorboard" }
          : { left: "leftFootrest", right: "rightFootrest" },
      },
      ...(scooter ? [] : sides.map(({ side, sign, end }) => ({
        id: `${side}Flank` as const,
        kind: "surface" as const,
        at: {
          part: "seat",
          align: { x: end },
          facing: {
            out: { x: sign, y: 0, z: 0 },
            along: { x: 0, y: 0, z: 1 },
          },
        },
      }))),
      ...sides.map(({ side, sign, end }) => ({
        id: `${side}Grip` as const,
        kind: "handle" as const,
        symmetry: "round" as const,
        at: {
          part: "handlebar",
          align: { y: end },
          offset: { x: -0.06 * sign },
          ...UPRIGHT,
        },
        grip: "power" as const,
        aperture: gripDiameter,
        length: 0.12,
      })),
      ...(scooter
        ? sides.map(({ side, sign }) => ({
            id: `${side}Floorboard` as const,
            kind: "surface" as const,
            at: {
              part: "floorboard",
              align: { y: "max" as const },
              offset: { x: sign * 0.1 },
            },
          }))
        : []),
    ],
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "metal",
      rests: "rubber",
      ground: "asphalt",
    },
  };
}
