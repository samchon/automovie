import { JUMP_ROPE_CORD } from "./JUMP_ROPE_CORD";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeJumpRope } from "../../models/gym/AutoMovieArchetypeJumpRope";
import { JUMP_ROPE_BANDS } from "./JUMP_ROPE_BANDS";
import { JUMP_ROPE_CABLES } from "./JUMP_ROPE_CABLES";
import { JUMP_ROPE_HANDLES } from "./JUMP_ROPE_HANDLES";
import { JUMP_ROPE_UNITS } from "./JUMP_ROPE_UNITS";
import { declareJumpRope } from "./declareJumpRope";

/** Declare a skipping rope, straight or opened into a staged loop. */
export function createJumpRopeArchetype(
  params: AutoMovieArchetypeJumpRope.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeJumpRope.Affordance,
  AutoMovieArchetypeJumpRope.Dimension
> {
  const { swing, mass, gripDiameter } = params;
  const half = { dimension: "halfSpan" } as const;
  const reach = { dimension: "reach" } as const;
  const stock = { dimension: "stock" } as const;
  return declareJumpRope({
    family: "jumpRope", units: JUMP_ROPE_UNITS, seed,
    fixed: { mass, gripDiameter, ...swing },
    bands: JUMP_ROPE_BANDS,
    limits: {
      mass: { unit: "kg", required: true, minimum: 0, maximum: null, open: "minimum", source: "Weighed assembled rope." },
      ...(swing === undefined ? {} : {
        separation: {
          unit: "m", required: true, minimum: JUMP_ROPE_CORD, maximum: "stock", open: "minimum",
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
        type: "run-length",
        straights: ["leg", "leg"],
        arcs: [{ radius: "halfSpan", sweep: 180 }],
      },
    },
    choices: {
      cable: {
        value: params.cable,
        options: {
          "10ft": { figures: { stock: JUMP_ROPE_CABLES["10ft"].length } },
          "11ft": { figures: { stock: JUMP_ROPE_CABLES["11ft"].length } },
        },
      },
      handle: {
        value: params.handle,
        options: {
          "SR-1": { figures: JUMP_ROPE_HANDLES["SR-1"] },
          "SR-1S": { figures: JUMP_ROPE_HANDLES["SR-1S"] },
          "SR-1L": { figures: JUMP_ROPE_HANDLES["SR-1L"] },
        },
      },
    },
    constraints: [{
      terms: { length: 1, stock: -1 }, maximum: 0,
      reason: "The loop is cut from the available cable.",
    }],
  }, params);
}
