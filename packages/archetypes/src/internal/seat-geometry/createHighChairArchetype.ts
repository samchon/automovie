import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeHighChair } from "../../models/furniture/AutoMovieArchetypeHighChair";
import { HIGH_CHAIR_BANDS } from "./HIGH_CHAIR_BANDS";
import { HIGH_CHAIR_UNITS } from "./HIGH_CHAIR_UNITS";

type Dimension = AutoMovieArchetypeHighChair.Dimension;

/** A leg's diameter and the seat shell's thickness, estimates, metres. */
const LEG: number = 0.025;
const SHELL: number = 0.02;

const LEGS = [
  ["leg-1", 1, "max", 1, "max"],
  ["leg-2", -1, "min", 1, "max"],
  ["leg-3", 1, "max", -1, "min"],
  ["leg-4", -1, "min", -1, "min"],
] as const;

const MASS_LIMIT: IAutoMovieModelLimit<Dimension> = {
  minimum: 0,
  maximum: null,
  open: "minimum",
  required: true,
  unit: "kg",
  source: "Supply the measured empty high chair mass in kilograms.",
};

/** A high chair whose legs splay from the seat's corners to its footprint. */
export function createHighChairArchetype(
  params: AutoMovieArchetypeHighChair.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHighChair.Affordance,
  Dimension
> {
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const height = { dimension: "height" } as const;
  const seatHeight = { dimension: "seatHeight" } as const;
  const seatWidth = { dimension: "seatWidth" } as const;
  const seatDepth = { dimension: "seatDepth" } as const;
  const back: IAutoMovieModelDeclaration.IArithmetic<Dimension> = {
    operator: "-",
    left: height,
    right: seatHeight,
  };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "highChair",
    name: "high chair",
    draw: {
      family: "highChair",
      units: HIGH_CHAIR_UNITS,
      seed,
      fixed: params,
      bands: HIGH_CHAIR_BANDS,
      limits: { mass: MASS_LIMIT },
    },
    parts: [
      ...LEGS.map(
        ([
          leg,
          sx,
          x,
          sz,
          z,
        ]): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id: leg,
          shape: {
            type: "strut",
            radius: LEG / 2,
            from: {
              part: null,
              offset: {
                x: {
                  operator: "+",
                  left: { operator: "*", left: 0.5 * sx, right: width },
                  right: -0.5 * sx * LEG,
                },
                y: LEG / 2,
                z: {
                  operator: "+",
                  left: { operator: "*", left: 0.5 * sz, right: depth },
                  right: -0.5 * sz * LEG,
                },
              },
            },
            to: { part: "seat", align: { x, y: "min", z } },
            round: true,
          },
          color: "#d9c7a7",
        }),
      ),
      {
        id: "seat",
        shape: {
          type: "box",
          width: seatWidth,
          height: SHELL,
          depth: seatDepth,
        },
        color: "#f2f2f2",
      },
      {
        id: "back",
        shape: {
          type: "box",
          width: seatWidth,
          height: back,
          depth: SHELL,
        },
        color: "#f2f2f2",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: seatHeight } },
        child: { part: "seat", align: { y: "max" } },
      },
      {
        parent: { part: "seat", align: { y: "max", z: "min" } },
        child: { part: "back", align: { y: "min", z: "max" } },
      },
    ],
    sites: [
      {
        id: "seat",
        kind: "seat",
        at: { part: "seat", align: { y: "max", z: "max" } },
        width: seatWidth,
        depth: seatDepth,
      },
    ],
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "plastic",
    },
  };
}
