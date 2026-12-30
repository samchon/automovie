import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRing } from "../../models/gym/AutoMovieArchetypeRing";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { RING_GUIDE } from "./RING_GUIDE";
import { RING_UNITS } from "./RING_UNITS";
import { declareRing } from "./declareRing";
import { declareRopeLevels } from "./declareRopeLevels";

/** Declare a boxing or kickboxing ring. */
export function createRingArchetype(
  params: AutoMovieArchetypeRing.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeRing.Affordance, Dimension> {
  const { size, platform, postDiameter, mass, apron, postInset, rope, give } = params;
  const { levels: ropes, ...guide } = RING_GUIDE;
  const levels: readonly number[] = params.levels ?? ropes;
  const { highest, grips } = declareRopeLevels(levels);
  return declareRing(
    withReference<Dimension>({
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
        topRope: params.topRope,
      },
      laws: { topRope: highest },
      limits: authoredLimits<Dimension>(RING_UNITS, {
        size: "The ropes close a square to fight in.",
        platform: "The canvas lies over the floor.",
        topRope: "The top rope runs over the canvas.",
        apron: "The deck reaches out beyond the ropes.",
        postInset: "The posts stand on the deck.",
        rope: "A rope has a thickness.",
        postDiameter: "A post is a round bar.",
        mass: "The ring has a weight.",
        ...(give === undefined ? {} : { give: "A rope gives under what leans on it." }),
      }),
      constraints: [
        {
          terms: { apron: 1, postInset: -1 },
          minimum: 0,
          reason: "The posts stand at the ropes' corners or outside them.",
        },
      ],
    }, guide),
    params,
    levels,
    highest,
    grips,
  );
}

type Dimension = AutoMovieArchetypeRing.Dimension;
