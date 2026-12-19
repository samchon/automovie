import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeLectern } from "../../models/furniture/AutoMovieArchetypeLectern";
import { LECTERN_BANDS } from "./LECTERN_BANDS";
import { LECTERN_UNITS } from "./LECTERN_UNITS";

/** The reading surface's thickness: an estimate, metres. */
const SLAB: number = 0.02;

/**
 * How far the 15.75 inch reading surface rises and runs at its 15 degree slope,
 * metres. Both figures are fixed, so the two are data.
 */
const RISE: number = 0.1035405589932634;
const RUN: number = 0.3864186268069418;

/** A wooden lectern whose reading surface slopes down toward `+Z`. */
export function createLecternArchetype(
  params: AutoMovieArchetypeLectern.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeLectern.Affordance,
  AutoMovieArchetypeLectern.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "lectern",
    units: LECTERN_UNITS,
    seed,
    fixed: params,
    bands: LECTERN_BANDS,
  });
  if (!dimensions.success) return dimensions;
  const { width, depth, height, slope, mass } = dimensions.value
    .values as Readonly<Record<AutoMovieArchetypeLectern.Dimension, number>>;
  const cabinet: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1, powers: { height: 1 } }, { factor: -RISE }] },
    { height },
  );
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "lectern",
    dimensions: dimensions.value,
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
    physics: { mass, material: "wood" },
  });
}
