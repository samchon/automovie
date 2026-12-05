import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { SIEGE_ARM_REST } from "./SIEGE_ARM_REST";
import { laySiegeArm } from "./laySiegeArm";

import { SIEGE_BANDS } from "../siege-geometry/SIEGE_BANDS";
import { SIEGE_ENGINE_UNITS } from "./SIEGE_ENGINE_UNITS";

import { AutoMovieArchetypeSiegeEngine } from "../../weapons/AutoMovieArchetypeSiegeEngine";

/**
 * A siege engine that throws a stone: a counterweight trebuchet, its arm swung
 * up by a box hanging from its short end, or a mangonel, a traction trebuchet
 * whose short end the crew hauls down, its pull taken as the weight that would
 * pull as hard.
 */
export function createSiegeEngineArchetype(
  params: AutoMovieArchetypeSiegeEngine.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeSiegeEngine.Affordance,
  AutoMovieArchetypeSiegeEngine.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeSiegeEngine.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeSiegeEngine.Dimension>(
      "siegeEngine",
      SIEGE_ENGINE_UNITS,
      seed,
      params,
    );
  const kind: AutoMovieArchetypeSiegeEngine.Kind = params.kind;
  draw.dimensions(SIEGE_BANDS[kind], SIEGE_BANDS);
  // The arm's rise past level: released from its cocked travel it swings through its rest, the long end straight up, and as far again, energy being kept.
  draw.derive("reach", 2 * SIEGE_ARM_REST + draw.values.cocked!);
  const d: Partial<Record<AutoMovieArchetypeSiegeEngine.Dimension, number>> =
    {
      ...draw.values,
    };
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeSiegeEngine.Affordance,
    AutoMovieArchetypeSiegeEngine.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "wood",
    id: params.id,
    name: kind,
    draw,
  });
  laySiegeArm(builder, d, kind === "trebuchet");
  return builder.build(d.mass!);
}
