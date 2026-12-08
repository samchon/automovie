import { IAutoMovieCompiledFilmEffect, IAutoMovieFilmTimeline } from "@automovie/interface";
import { AutoMovieEngineEffect } from "../../../effectRuntime/AutoMovieEngineEffect";
import { filmEffectIdentity } from "./filmEffectIdentity";
import { filmEffectWorld } from "./filmEffectWorld";

/**
 * Invoke the real production film-effect materializer using the existing
 * identity, 24-fps clock, world and borrowed timeline effect track. The result
 * is product output and is not an independent expected population.
 */
export function materializedFilmEffects(
  timeline: IAutoMovieFilmTimeline,
): IAutoMovieCompiledFilmEffect[] {
  return AutoMovieEngineEffect.materializeProductionFilmEffects({
    identity: filmEffectIdentity(timeline),
    frameRate: 24,
    world: filmEffectWorld(),
    effects: timeline.tracks.effects,
  });
}
