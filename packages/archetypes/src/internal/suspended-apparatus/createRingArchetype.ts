import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRing } from "../../models/gym/AutoMovieArchetypeRing";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { RING_BANDS } from "./RING_BANDS";
import { RING_GUIDE } from "./RING_GUIDE";
import { RING_UNITS } from "./RING_UNITS";
import { declareRing } from "./declareRing";

/** Declare a boxing or kickboxing ring. */
export function createRingArchetype(
  params: AutoMovieArchetypeRing.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeRing.Affordance, Dimension> {
  const { size, platform, postDiameter, mass, apron, postInset, rope, give, levels } = params;
  return declareRing(
    {
      family: "ring",
      units: RING_UNITS,
      seed,
      fixed: {
        size,
        platform,
        postDiameter,
        mass,
        apron,
        postInset,
        rope,
        give,
        topRope: params.topRope ?? (levels === undefined ? undefined : Math.max(...levels)),
      },
      bands: RING_BANDS,
      limits: authoredLimits<Dimension>(RING_UNITS, {
        mass: "Measured mass of the apparatus.",
        postDiameter: "Measured postDiameter of the apparatus.",
        ...(give === undefined ? {} : { give: "A rope gives under what leans on it." }),
      }),
      constraints: [
        {
          terms: { apron: 1, postInset: -1 },
          minimum: 0,
          reason: "The posts stand at the ropes' corners or outside them.",
        },
      ],
    },
    params,
    levels ?? RING_GUIDE.levels,
  );
}

type Dimension = AutoMovieArchetypeRing.Dimension;
