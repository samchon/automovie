import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeDinghy } from "../../vehicles/AutoMovieArchetypeDinghy";
import { DINGHY_BANDS } from "./DINGHY_BANDS";
import { DINGHY_UNITS } from "./DINGHY_UNITS";
import type { DinghyBuilder } from "./DinghyBuilder";
import { helmDinghy } from "./helmDinghy";
import { hullDinghy } from "./hullDinghy";
import { rigDinghy } from "./rigDinghy";

/**
 * Build a two-person sailing dinghy with an open footwell.
 *
 * @param params Optional scene ID and values equal to the figures in
 *   `DINGHY_BANDS`.
 * @param seed Draws within each free dimension's band. Omit for midpoints.
 * @returns The dinghy.
 * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
 */
export function createDinghyArchetype(
  params: AutoMovieArchetypeDinghy.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeDinghy.Affordance,
  AutoMovieArchetypeDinghy.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeDinghy.Dimension> =
    new AutoMovieArchetypeDrawSession(
      "dinghy",
      DINGHY_UNITS,
      seed,
      params,
    );
  const dimensions: Record<AutoMovieArchetypeDinghy.Dimension, number> =
    draw.dimensions(DINGHY_BANDS);
  const builder: DinghyBuilder = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "plastic",
    name: "two-person sailing dinghy",
    id: params.id,
    draw,
  });
  hullDinghy(builder, dimensions.length, dimensions.beam);
  rigDinghy(builder, dimensions.length);
  helmDinghy(builder, dimensions.length);
  return builder.build(dimensions.mass);
}
