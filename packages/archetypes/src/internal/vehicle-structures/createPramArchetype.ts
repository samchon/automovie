import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypePram } from "../../models/vehicles/land/AutoMovieArchetypePram";
import { PRAM_BANDS } from "./PRAM_BANDS";
import { PRAM_UNITS } from "./PRAM_UNITS";
import { PRAM_WHEEL } from "./PRAM_WHEEL";
import { UPRIGHT } from "./UPRIGHT";

type Dim = AutoMovieArchetypePram.Dimension;
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, Dim>;

const POSITIVE_LENGTH: IAutoMovieModelLimit<Dim> = {
  required: true,
  minimum: 0,
  maximum: null,
  open: "minimum",
  unit: "m",
  source: "Authored pram bassinet or push-bar measurement in metres.",
};

/** A bassinet on a four-wheeled chassis, pushed by a bar at its back. */
export function createPramArchetype(
  params: AutoMovieArchetypePram.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypePram.Affordance, Dim> {
  const { location, id, ...fixed } = params;
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const handleHeight = { dimension: "handleHeight" } as const;
  const mass = { dimension: "mass" } as const;
  const clearance = { dimension: "clearance" } as const;
  const depth = { dimension: "depth" } as const;
  const floor = { dimension: "floor" } as const;
  const reach = { dimension: "reach" } as const;
  const grip = { dimension: "grip" } as const;

  const bed: Bind<number> = { operator: "-", left: length, right: reach };
  const barLength: Bind<number> = { operator: "-", left: width, right: 0.1 };
  const ahead: Bind<number> = { operator: "*", left: 0.5, right: bed };
  const behind: Bind<number> = {
    operator: "-",
    left: { operator: "*", left: -0.5, right: bed },
    right: reach,
  };
  const gripRadius: Bind<number> = { operator: "*", left: 0.5, right: grip };
  return {
    type: "model",
    location,
    id: id ?? "pram",
    name: "pram",
    draw: {
      family: "pram",
      units: PRAM_UNITS,
      seed,
      fixed,
      bands: PRAM_BANDS,
      limits: {
        clearance: { ...POSITIVE_LENGTH, source: "Authored bassinet clearance above rear wheels." },
        depth: { ...POSITIVE_LENGTH, source: "Authored bassinet depth." },
        floor: {
          ...POSITIVE_LENGTH,
          maximum: "depth",
          open: "both",
          source: "Authored bassinet floor height inside depth.",
        },
        reach: {
          ...POSITIVE_LENGTH,
          maximum: "length",
          open: "both",
          source: "Authored push-bar reach behind the bassinet.",
        },
        grip: { ...POSITIVE_LENGTH, source: "Authored push-bar diameter." },
      },
      constraints: [
        {
          terms: { reach: 1, length: -1 },
          maximum: -0.04,
          reason: "Bassinet interior must leave positive length ahead of the push bar.",
        },
      ],
    },
    parts: [
      ...(
        [
          ["frontLeftWheel", 1, 1, PRAM_WHEEL.front],
          ["frontRightWheel", -1, 1, PRAM_WHEEL.front],
          ["backLeftWheel", 1, -1, PRAM_WHEEL.rear],
          ["backRightWheel", -1, -1, PRAM_WHEEL.rear],
        ] as const
      ).map(([wheel, side, end, radius]): Bind<IAutoMovieModelElement> => {
        const z: Bind<number> = { operator: "*", left: end, right: ahead };
        const xCenter: Bind<number> = { operator: "*", left: side / 2, right: width };
        return {
          id: wheel,
          shape: {
            type: "strut",
            radius,
            from: {
              part: null,
              offset: {
                x: { operator: "-", left: xCenter, right: 0.015 },
                y: radius,
                z,
              },
            },
            to: {
              part: null,
              offset: {
                x: { operator: "+", left: xCenter, right: 0.015 },
                y: radius,
                z,
              },
            },
          },
          color: "#1d1f22",
        };
      }),
      {
        id: "bassinet",
        shape: {
          type: "box",
          width: { operator: "-", left: width, right: 0.06 },
          height: depth,
          depth: bed,
        },
        color: "#3a4a6b",
      },
      ...(
        [
          ["leftPushRod", "max", 1],
          ["rightPushRod", "min", -1],
        ] as const
      ).map(([rod, edge, side]): Bind<IAutoMovieModelElement> => ({
        id: rod,
        shape: {
          type: "strut",
          radius: gripRadius,
          from: {
            part: "bassinet",
            align: { x: edge, y: "max", z: "min" },
            offset: { x: -side * 0.02 },
          },
          to: {
            part: null,
            offset: {
              x: { operator: "*", left: side / 2, right: barLength },
              y: handleHeight,
              z: behind,
            },
          },
        },
        color: "#8a8d91",
      })),
      {
        id: "bar",
        shape: {
          type: "strut",
          radius: gripRadius,
          from: { part: "rightPushRod", align: { y: "max" } },
          to: { part: "leftPushRod", align: { y: "max" } },
        },
        color: "#2c2f33",
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: {
            y: { operator: "+", left: 2 * PRAM_WHEEL.rear, right: clearance },
          },
        },
        child: { part: "bassinet", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "handle",
        kind: "bar",
        symmetry: "round",
        at: { part: "bar", ...UPRIGHT },
        grip: "power",
        aperture: grip,
        length: barLength,
      },
      {
        id: "bassinet",
        kind: "surface",
        at: {
          part: "bassinet",
          align: { y: "min" },
          offset: { y: floor },
        },
        width: barLength,
        depth: { operator: "-", left: bed, right: 0.04 },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
