import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeJerseyBarrier } from "../AutoMovieArchetypeJerseyBarrier";
import { JerseyBarrierRecipe } from "./JerseyBarrierRecipe";
import { ObstacleDraw } from "./ObstacleDraw";

/*
 * A concrete road barrier with its base, upper face and front edge retained for
 * crossing checks.
 *
 * The documented section fixes the high top and projected footprint. The
 * barrier keeps the three-box approximation of the original sloped section. The
 * object stands on Y = 0 and is approached from +Z.
 * Parameter params: The scene identifier and any dimensions to fix inside their
 * bands.
 * Parameter seed: The seed for the draws the author leaves open.
 * Returns: The fixed model with its typed contacts.
 * If a supplied override lies outside the
 * selected profile.
 */
export function createJerseyBarrier(
  params: AutoMovieArchetypeJerseyBarrier.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeJerseyBarrier.Affordance,
  AutoMovieArchetypeJerseyBarrier.Dimension
> {
  const {
    builder,
    d,
  }: ObstacleDraw.IObstacle<AutoMovieArchetypeJerseyBarrier.Affordance> =
    ObstacleDraw.begin(
      "jerseyBarrier",
      "concrete barrier",
      "concrete",
      params,
      seed,
    );
  const length: number = d.length!;
  const base: number = d.width!;
  const curb: number = d.curb!;
  const lower: number = d.lowerFace!;
  const upper: number = d.height! - curb - lower;
  const top: number = d.top!;
  const middle: number =
    base -
    (2 * lower) /
      Math.tan(JerseyBarrierRecipe.LOWER_FACE * AutoMovieArchetypeUnits.DEGREE);
  const centre: number = base / 2;
  builder.box(
    "curb",
    AutoMovieEngineVector3.create(length, curb, base),
    AutoMovieEngineVector3.create(0, curb / 2, centre),
    {
      color: "#b5b2aa",
    },
  );
  builder.box(
    "lower",
    AutoMovieEngineVector3.create(length, lower, (base + middle) / 2),
    AutoMovieEngineVector3.create(0, curb + lower / 2, centre),
    {
      color: "#b5b2aa",
    },
  );
  builder.box(
    "upper",
    AutoMovieEngineVector3.create(length, upper, top),
    AutoMovieEngineVector3.create(0, curb + lower + upper / 2, centre),
    {
      color: "#b5b2aa",
    },
  );
  ObstacleDraw.ledge(builder, d.height!, length, top, centre);
  return builder.build(d.massPerMetre! * d.length!);
}
