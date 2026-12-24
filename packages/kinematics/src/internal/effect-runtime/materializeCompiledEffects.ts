import {
  AutoMovieGeometryCanonicalJson,
  AutoMovieGeometryText,
  AutoMovieGeometryTextDigest,
} from "@automovie/geometry";
import type {
  IAutoMovieCompiledEffect,
  IAutoMovieMaterializeCompiledEffects,
  IAutoMovieShotEffectCue,
} from "@automovie/interface";

import { admitEffectTransport } from "./admitEffectTransport";

export function materializeCompiledEffects(
  props: IAutoMovieMaterializeCompiledEffects.IProps,
): IAutoMovieCompiledEffect[] {
  if (!Number.isFinite(props.fixedStepSeconds) || props.fixedStepSeconds <= 0)
    throw new RangeError("A finite positive effect step is required.");
  function index<T extends { id: string }>(
    rows: readonly T[],
  ): Map<string, T | null> {
    const result = new Map<string, T | null>();
    for (const item of rows)
      result.set(item.id, result.has(item.id) ? null : item);
    return result;
  }
  const zones = index(props.world.effectZones);
  const recipes = index(props.world.effectRecipes);
  const seen = new Set<string>();
  return [...props.cues]
    .sort(
      (left: IAutoMovieShotEffectCue, right: IAutoMovieShotEffectCue): number =>
        AutoMovieGeometryText.compareCodeUnits(left.id, right.id),
    )
    .map((cue: IAutoMovieShotEffectCue): IAutoMovieCompiledEffect => {
      if (seen.has(cue.id)) throw new Error("Duplicate effect cue " + cue.id);
      seen.add(cue.id);
      const zone = zones.get(cue.zone);
      if (!zone)
        throw new Error("Missing or ambiguous effect zone " + cue.zone);
      const recipe = recipes.get(zone.recipe);
      if (!recipe)
        throw new Error("Missing or ambiguous effect recipe " + zone.recipe);
      if (
        !Number.isFinite(cue.start) || !Number.isFinite(cue.end) || cue.end <= cue.start
      )
        throw new RangeError("Expected a nonempty interval for " + cue.id);
      admitEffectTransport(recipe);
      const seedDigest: string = AutoMovieGeometryTextDigest.sha256(
        AutoMovieGeometryCanonicalJson.canonicalize(
          props.type === "shot"
            ? {
                protocol: "automovie.effect-stream.v1",
                shot: props.contract.id,
                cue: cue.id,
                recipeSeed: recipe.seed,
                zoneSeed: zone.seed,
              }
            : {
                protocol: "automovie.film-effect-seed.v1",
                owner: props.seedOwner,
                cue: cue.id,
                recipe,
                zone,
              },
        ),
      );
      const core: Omit<IAutoMovieCompiledEffect, "digest"> = {
        version: 1,
        id: cue.id,
        zone: zone.id,
        kind: recipe.kind,
        bounds: structuredClone(zone.bounds),
        seed: Number.parseInt(seedDigest.slice(7, 20), 16),
        recipe: structuredClone(recipe),
        start: cue.start,
        end: cue.end,
        intensity: structuredClone(cue.intensity),
        ...(cue.event === undefined ? {} : { event: cue.event }),
        fixedStepDuration: props.fixedStepSeconds,
      };
      return {
        ...core,
        digest: AutoMovieGeometryTextDigest.sha256(AutoMovieGeometryCanonicalJson.canonicalize(core)),
      };
    });
}
