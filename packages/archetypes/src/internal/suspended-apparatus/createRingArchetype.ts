import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeRing } from "../../models/gym/AutoMovieArchetypeRing";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { RING_BANDS } from "./RING_BANDS";
import { RING_LEVELS } from "./RING_LEVELS";
import { RING_UNITS } from "./RING_UNITS";
import { declareRing } from "./declareRing";

type Dimension = AutoMovieArchetypeRing.Dimension;

/** Declare a boxing or kickboxing ring. */
export function createRingArchetype(
  params: AutoMovieArchetypeRing.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeRing.Affordance, Dimension> {
  const { size, platform, postDiameter, mass, apron, rope, levels } = params;
  const stated = {
    size, platform, postDiameter, mass, apron, rope,
    topRope: params.topRope ?? (levels === undefined ? undefined : Math.max(...levels)),
  };
  return declareRing({
    family: "ring",
    units: RING_UNITS,
    seed,
    fixed: stated,
    ...withLimits(stated),
    // @todo Waits for geometry's relation between parts: a post stands wholly on the
    // deck. It replaces this inequality.
    constraints: [
      { terms: { postDiameter: 1, apron: -2 }, maximum: 0, reason: "Each post stands wholly on the deck." },
    ],
  }, params, levels ?? RING_LEVELS);
}

function withLimits(stated: Readonly<Partial<Record<Dimension, number | undefined>>>) {
  const { bands, limits } = statedOrPublished<Dimension>(RING_BANDS, RING_UNITS, stated);
  return {
    bands,
    limits: {
      ...limits,
      ...authoredLimits<Dimension>(RING_UNITS, {
        mass: "Measured mass of the apparatus.",
        postDiameter: "Measured postDiameter of the apparatus.",
      }),
    },
  };
}
