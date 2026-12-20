import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeLectern } from "../../models/furniture/AutoMovieArchetypeLectern";
import { LECTERN_BANDS } from "./LECTERN_BANDS";
import { LECTERN_UNITS } from "./LECTERN_UNITS";

type Dimension = AutoMovieArchetypeLectern.Dimension;

/** The reading surface's thickness: an estimate, metres. */
const SLAB: number = 0.02;

/**
 * How far the 15.75 inch reading surface rises and runs at its 15 degree slope,
 * metres. Both figures are fixed, so the two are data.
 */
const RISE: number = 0.1035405589932634;
const RUN: number = 0.3864186268069418;

const MASS_LIMIT: IAutoMovieModelLimit<Dimension> = {
  minimum: 0,
  maximum: null,
  open: "minimum",
  required: true,
  unit: "kg",
  source: "Supply the measured empty lectern mass in kilograms.",
};

/** A wooden lectern whose reading surface slopes down toward `+Z`. */
export function createLecternArchetype(
  params: AutoMovieArchetypeLectern.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLectern.Affordance,
  Dimension
> {
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const slope = { dimension: "slope" } as const;
  const cabinet: IAutoMovieModelDeclaration.IArithmetic<Dimension> = {
    operator: "-",
    left: { dimension: "height" },
    right: RISE,
  };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "lectern",
    name: "lectern",
    draw: {
      family: "lectern",
      units: LECTERN_UNITS,
      seed,
      fixed: params,
      bands: LECTERN_BANDS,
      limits: { mass: MASS_LIMIT },
    },
    parts: [
      {
        id: "cabinet",
        shape: {
          type: "box",
          width,
          height: cabinet,
          depth: RUN,
        },
        color: "#6b4a2f",
      },
      {
        id: "surface",
        shape: { type: "box", width, height: SLAB, depth },
        color: "#7d5a3c",
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "cabinet", align: { y: "min" } },
      },
      {
        parent: {
          part: "cabinet",
          align: { y: "max", z: "max" },
          turn: { x: slope },
        },
        child: { part: "surface", align: { y: "max", z: "max" } },
      },
    ],
    sites: [
      {
        id: "top",
        kind: "surface",
        at: { part: "surface", align: { y: "max" } },
        width,
        depth,
      },
      {
        id: "front",
        kind: "ledge",
        at: { part: "surface", align: { y: "max", z: "max" } },
        length: width,
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
}
