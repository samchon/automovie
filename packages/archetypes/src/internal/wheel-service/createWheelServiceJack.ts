import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeWheelService } from "../../models/vehicles/land/AutoMovieArchetypeWheelService";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { WHEEL_SERVICE_SIZE } from "./WHEEL_SERVICE_SIZE";
import { createWheelServiceHub } from "./createWheelServiceHub";
import { declareWheelServicePart } from "./declareWheelServicePart";

type Row = IAutoMovieModelDeclaration.IBind<IBoxRow, "mass">;

const HOUSING = { color: "#ad3827", surface: "steel" } as const;
const STEEL = { color: "#777f88", surface: "steel" } as const;

/**
 * A rack in a square guide, raised by a crank on its pinion. The hub it lifts
 * stands on the same floor only to be measured from. The jack's own sizes are
 * authored.
 */
export function createWheelServiceJack(
  { id, location, mass }: AutoMovieArchetypeWheelService.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeWheelService.JackAffordance, "mass"> {
  const size: typeof WHEEL_SERVICE_SIZE = WHEEL_SERVICE_SIZE;
  const guide: number = 0.163;
  const opening: number = 0.048;
  const wall: number = 0.014;
  const saddle: number = 0.08;
  const saddleThickness: number = 0.016;
  const rackBottom: number = 0.034;
  const reach: number = 0.112;
  const handle: number = 0.083;
  const boxes: Row[] = [
    {
      id: "base",
      size: [0.24, 0.02, 0.2],
      on: { part: null },
      by: { y: "min" },
      ...HOUSING,
    },
    ...([-1, 1] as const).flatMap((side): Row[] => [
      {
        id: `guide-x-${side}`,
        size: [wall, guide, opening + 2 * wall],
        on: {
          part: "base",
          align: { y: "max" },
          offset: { x: (side * opening) / 2 },
        },
        by: { x: side > 0 ? "min" : "max", y: "min" },
        ...HOUSING,
      },
      {
        id: `guide-z-${side}`,
        size: [opening, guide, wall],
        on: {
          part: "base",
          align: { y: "max" },
          offset: { z: (side * opening) / 2 },
        },
        by: { y: "min", z: side > 0 ? "min" : "max" },
        ...HOUSING,
      },
    ]),
    {
      // Its top bears on the hub's lift point, straight up from the floor.
      id: "saddle",
      size: [saddle, saddleThickness, saddle],
      on: {
        part: null,
        cast: {
          from: { part: null },
          stop: { plane: { part: "hub", contact: "liftPoint" } },
        },
        axes: "model",
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
      by: { y: "max" },
      ...STEEL,
    },
  ];
  const { parts, connections } = declareBoxes<"mass">(boxes);
  return declareWheelServicePart<AutoMovieArchetypeWheelService.JackAffordance>({
    material: "steel",
    family: "serviceJack",
    name: "rack jack",
    id, location, mass,
    rests: "steel",
    parts: [
      {
        id: "hub",
        envelope: true,
        shape: {
          type: "assembly",
          // Only its lift point is read, so the mass handed to it weighs nothing.
          model: createWheelServiceHub({ location, mass }),
        },
      },
      ...parts,
      {
        id: "rack",
        shape: {
          type: "strut",
          section: { width: 0.044, depth: 0.044 },
          from: { part: null, offset: { y: rackBottom } },
          to: { part: "saddle", align: { y: "min" } },
        },
        ...STEEL,
      },
      ...declareBars([
        {
          id: "pinion-shaft",
          radius: 0.011,
          from: {
            part: null,
            offset: { y: 0.154, z: opening / 2 + wall },
          },
          to: { part: null, offset: { y: 0.154, z: 0.063 } },
          ...STEEL,
        },
        {
          id: "crank-arm",
          radius: 0.008,
          from: { part: "pinion-shaft", align: { y: "max" } },
          to: {
            part: "pinion-shaft",
            align: { y: "max" },
            axes: "model",
            offset: { x: reach },
          },
          ...STEEL,
        },
        {
          id: "crank-grip",
          radius: 0.012,
          from: { part: "crank-arm", align: { y: "max" } },
          to: {
            part: "crank-arm",
            align: { y: "max" },
            axes: "model",
            offset: { z: handle },
          },
          color: "#26292e",
          surface: "rubber",
        },
      ]),
    ],
    connections: [
      ...connections,
      { parent: { part: null }, child: { part: "hub" } },
    ],
    joints: [
      {
        id: "turn",
        kind: "crank",
        at: {
          part: "pinion-shaft",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        carries: ["pinion-shaft", "crank-arm", "crank-grip"],
        rides: null,
        travel: 360,
        radius: reach,
      },
      {
        // One turn of the pinion raises the rack by its pitch circumference.
        id: "lift",
        kind: "slider",
        at: {
          part: "rack",
          align: { y: "min" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        carries: ["rack", "saddle"],
        rides: null,
        travel: size.jackRise,
        follows: { type: "ratio", id: "turn", ratio: size.jackRise / 360 },
      },
    ],
    sites: [
      {
        id: "handle",
        kind: "handle",
        at: {
          part: "crank-grip",
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        symmetry: "round",
        aperture: 0.024,
        length: handle,
      },
      {
        id: "saddle",
        kind: "surface",
        at: { part: "saddle", align: { y: "max" } },
        width: saddle,
        depth: saddle,
      },
    ],
  });
}
