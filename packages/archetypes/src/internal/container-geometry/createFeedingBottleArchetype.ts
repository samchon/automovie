import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeFeedingBottle } from "../../models/props/container/AutoMovieArchetypeFeedingBottle";
import { TWICE } from "../model-laws/TWICE";
import { FEEDING_BOTTLE_BANDS } from "./FEEDING_BOTTLE_BANDS";
import { FEEDING_BOTTLE_UNITS } from "./FEEDING_BOTTLE_UNITS";

/** The barrel's radius and the teat's length, metres. */
const BARREL: number = 0.03;
const TEAT: number = 0.03;

/** A round plastic bottle with a teat on top. */
export function createFeedingBottleArchetype(
  params: AutoMovieArchetypeFeedingBottle.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeFeedingBottle.Affordance,
  AutoMovieArchetypeFeedingBottle.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "feedingBottle",
    units: FEEDING_BOTTLE_UNITS,
    seed,
    fixed: params,
    bands: FEEDING_BOTTLE_BANDS,
  });
  if (!dimensions.success) return dimensions;
  const { height, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeFeedingBottle.Dimension, number>
  >;
  const barrel: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1, powers: { height: 1 } }, { factor: -TEAT }] },
    { height },
  );
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "a feeding bottle",
    dimensions: dimensions.value,
    parts: [
      {
        id: "barrel",
        shape: { type: "cylinder", radius: BARREL, height: barrel },
        color: "#f4f1ea",
        share: 0.9,
      },
      {
        id: "teat",
        shape: { type: "cylinder", radius: 0.008, height: TEAT },
        color: "#e2b07a",
        share: 0.1,
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "barrel", align: { y: "min" } } },
      {
        parent: { part: "barrel", align: { y: "max" } },
        child: { part: "teat", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "barrel",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: AutoMovieCoreModelCompiler.derive(TWICE, { a: BARREL }),
        length: barrel,
      },
      {
        id: "teat",
        kind: "socket",
        at: { part: "teat", align: { y: "max" } },
      },
    ],
    physics: { mass, material: "plastic" },
  });
}
