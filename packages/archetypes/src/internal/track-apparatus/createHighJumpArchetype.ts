import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHighJump } from "../../models/sport/equipment/AutoMovieArchetypeHighJump";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { ruleLimit } from "../authored-measures/ruleLimit";
import { withReference } from "../authored-measures/withReference";
import { HIGH_JUMP_APPARATUS } from "./HIGH_JUMP_APPARATUS";
import { HIGH_JUMP_BANDS } from "./HIGH_JUMP_BANDS";
import { HIGH_JUMP_PARTS } from "./HIGH_JUMP_PARTS";
import { HIGH_JUMP_REFERENCE } from "./HIGH_JUMP_REFERENCE";
import { HIGH_JUMP_UNITS } from "./HIGH_JUMP_UNITS";
import { declareHighJump } from "./declareHighJump";

/** Declare the uprights and the bar of a vertical jump. */
export function createHighJumpArchetype(
  params: AutoMovieArchetypeHighJump.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeHighJump.Affordance, Dimension> {
  const { kind } = params;
  const row = kind === undefined ? undefined : HIGH_JUMP_APPARATUS[kind];
  const holds = params.holds ?? row?.holds ?? "supports";
  const box = params.box ?? row?.box ?? false;
  const bands = kind === undefined ? {} : HIGH_JUMP_BANDS[kind];
  const limits = {
    ...authoredLimits<Dimension>(HIGH_JUMP_UNITS, {
      height: "The bar lies above the ground.",
      length: "The bar reaches from one upright to the other.",
      diameter: "The bar has a thickness.",
      endLength: "The bar's flat ends lie on what holds them.",
      endWidth: "The bar's flat ends have a width.",
      span: "The bar's holders stand apart.",
      above: "The uprights reach over the bar.",
      uprightDiameter: "An upright has a thickness.",
      baseLength: "An upright stands on a foot.",
      baseWidth: "An upright stands on a foot.",
      baseHeight: "An upright's foot has a thickness.",
      mass: "Weigh the complete assembly in kilograms.",
      ...(holds === "supports"
        ? {
            supportLength: "A support reaches under the bar's end.",
            supportWidth: "A support has a width.",
            supportThickness: "A support has a thickness.",
          }
        : {
            uprightSpan: "The uprights stand outside their arms.",
            armDiameter: "An arm has a thickness.",
            pegDiameter: "A peg has a thickness.",
            pegLength: "A peg reaches under the bar's end.",
            pegBacking: "A backing stands behind the bar's end.",
          }),
      ...(box
        ? {
            plateThickness: "The box's plates have a thickness.",
            boxLength: "The box has a length.",
            boxFloor: "The box's floor has a length.",
            boxDepth: "The box is sunk in the runway.",
            boxWidth: "The box is open at its front.",
            boxEnd: "The stop board has a foot.",
            boxTop: "The stop board has a top edge.",
          }
        : {}),
    }),
    setback: ruleLimit<Dimension>("m", 0, null, "The bar lies at the zero line or beyond it."),
    ...row?.limits,
  };
  return declareHighJump(
    withReference<Dimension>(
      {
        family: "highJump",
        units: HIGH_JUMP_UNITS,
        seed,
        fixed: params,
        bands,
        limits,
        choices: {
          parts: foreignSizes<Dimension>(
            HIGH_JUMP_UNITS,
            Object.keys(limits) as Dimension[],
          ),
        },
      },
      {
        ...HIGH_JUMP_PARTS.standard,
        ...HIGH_JUMP_PARTS[holds],
        ...("setback" in bands ? {} : { setback: 0 }),
        ...(kind === undefined || holds !== row?.holds ? {} : HIGH_JUMP_REFERENCE[kind]),
      },
    ),
    params,
    {
      name: row?.name ?? "bar on two uprights",
      holds,
      box,
      clear: row?.clear ?? 0,
    },
  );
}

type Dimension = AutoMovieArchetypeHighJump.Dimension;
