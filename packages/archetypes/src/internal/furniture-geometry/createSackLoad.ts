import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLoad } from "../../models/furniture/AutoMovieArchetypeLoad";
import { quantity } from "../authored-measures/quantity";
import { roundedOutline } from "../device-parts/roundedOutline";
import { LOAD_SACK_BUILD } from "./LOAD_SACK_BUILD";
import { declareLoad } from "./declareLoad";

/**
 * A filled sack, held at half its thickness across either end.
 *
 * @todo A sack takes its shape from its filling. The compiler has no cloth shell
 *   that settles round a loose filling and sags between two hands; one replaces
 *   the rounded block.
 */
export function createSackLoad(
  params: AutoMovieArchetypeLoad.ISackParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeLoad.Affordance, Dimension> {
  const edge = params.edge ?? LOAD_SACK_BUILD.edge;
  const depth = quantity<Dimension>("depth");
  return declareLoad(params, seed, {
    name: "sack",
    parts: [
      {
        id: "sack",
        shape: {
          type: "extrusion",
          outer: roundedOutline(
            quantity<Dimension>("length"),
            quantity<Dimension>("height"),
            edge,
          ),
          depth,
        },
        color: params.color ?? LOAD_SACK_BUILD.color,
        surface: "fabric",
        ...(params.squeeze === undefined ? {} : { yields: params.squeeze }),
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "sack", align: { y: "min" } } },
    ],
    limits: {
      length: [2 * edge, "Both rounded edges fit."],
      height: [2 * edge, "Both rounded edges fit."],
      depth: [0, "The sack has a breadth."],
      mass: "Weighed sack with its contents.",
    },
    load: {
      minimum: 0,
      maximum: 0,
      unit: "kg",
      source: "A sack already includes its contents.",
    },
    holds: {
      left: { part: "sack", align: { x: "max" } },
      right: { part: "sack", align: { x: "min" } },
    },
    held: depth,
    mass: quantity<Dimension>("mass"),
    acoustic: "soft",
  });
}

type Dimension = AutoMovieArchetypeLoad.Dimension;
