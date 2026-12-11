import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { requireStockArchetype } from "../seeded-parameters/requireStockArchetype";
import { AutoMovieArchetypeVolleyballNet } from "../../sport/AutoMovieArchetypeVolleyballNet";
import { buildVolleyballCourtNet } from "./buildVolleyballCourtNet";
import { drawGoalBuild } from "./drawGoalBuild";

/** A volleyball net with class-specific height, side antennas and post grips. */
export function createVolleyballNetArchetype(
  params: AutoMovieArchetypeVolleyballNet.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeVolleyballNet.Affordance,
  AutoMovieArchetypeVolleyballNet.Dimension
> {
  const admitted = drawGoalBuild<AutoMovieArchetypeVolleyballNet.Affordance>("volleyballNet", params, seed);
  if (!admitted.success) return { ...admitted, value: null };
  const { builder, d } = requireStockArchetype(admitted);
  buildVolleyballCourtNet(builder, d);
  return { success: true, value: builder.build(d.mass!) };
}
