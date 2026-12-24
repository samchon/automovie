import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeJumpRope } from "../../models/gym/AutoMovieArchetypeJumpRope";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { modelChoice } from "../authored-measures/modelChoice";
import { withReference } from "../authored-measures/withReference";
import { JUMP_ROPE_CABLES } from "./JUMP_ROPE_CABLES";
import { JUMP_ROPE_HANDLES } from "./JUMP_ROPE_HANDLES";
import { JUMP_ROPE_REFERENCE } from "./JUMP_ROPE_REFERENCE";
import { JUMP_ROPE_UNITS } from "./JUMP_ROPE_UNITS";
import { declareJumpRope } from "./declareJumpRope";

/** Declare a skipping rope, straight or opened into a staged loop. */
export function createJumpRopeArchetype(
  params: AutoMovieArchetypeJumpRope.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeJumpRope.Affordance, Dimension> {
  const { swing, mass, gripDiameter, stock: cable, handleLength, cord } = params;
  const half = { dimension: "halfSpan" } as const;
  const reach = { dimension: "reach" } as const;
  const stock = { dimension: "stock" } as const;
  return declareJumpRope(withReference<Dimension>({
    family: "jumpRope", units: JUMP_ROPE_UNITS, seed,
    fixed: { mass, gripDiameter, stock: cable, handleLength, cord, ...swing },
    limits: {
      ...authoredLimits<Dimension>(JUMP_ROPE_UNITS, {
        mass: "The rope and its handles have a weight.",
        cord: "The cable has a thickness.",
        gripDiameter: "A hand closes round a handle.",
      }),
      ...(swing === undefined ? {} : {
        separation: {
          unit: "m", required: true, minimum: "cord", maximum: "stock", open: "minimum",
          source: "The loop must clear its cable diameter.",
        },
      } as const),
      ...(swing?.reach === undefined ? {} : {
        reach: {
          unit: "m", required: true, minimum: "halfSpan", maximum: "stock", open: "minimum",
          source: "Positive straight legs above the handle axis. Omit reach for a semicircle.",
        },
      } as const),
    },
    laws: swing === undefined ? {
      length: { operator: "*", left: 1, right: stock },
    } : {
      halfSpan: { operator: "*", left: 0.5, right: { dimension: "separation" } },
      ...(swing.reach === undefined ? { reach: { operator: "*" as const, left: 1, right: half } } : {}),
      leg: { operator: "-", left: reach, right: half },
      // Down one leg, round the half circle and up the other.
      length: {
        operator: "+",
        left: { operator: "*", left: 2, right: { dimension: "leg" } },
        right: { operator: "*", left: Math.PI, right: half },
      },
    },
    choices: {
      cable: modelChoice<Dimension>(params.cable, JUMP_ROPE_CABLES, JUMP_ROPE_UNITS, {
        stock: "The cable has a length.",
      }),
      handle: modelChoice<Dimension>(params.handle, JUMP_ROPE_HANDLES, JUMP_ROPE_UNITS, {
        handleLength: "A handle has a length.",
      }),
    },
    constraints: [{
      terms: { length: 1, stock: -1 }, maximum: 0,
      reason: "The loop is cut from the available cable.",
    }],
  }, JUMP_ROPE_REFERENCE), params);
}

type Dimension = AutoMovieArchetypeJumpRope.Dimension;
