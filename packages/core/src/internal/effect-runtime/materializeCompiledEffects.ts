import {
  AutoMovieGeometryCanonicalJson,
  AutoMovieGeometryRenderTarget,
  AutoMovieGeometryText,
} from "@automovie/geometry";
import type {
  IAutoMovieCompiledEffect,
  IAutoMovieEffectRecipe,
  IAutoMovieMaterializeCompiledEffects,
  IAutoMovieShotEffectCue,
  IAutoMovieWorldEffectZone,
} from "@automovie/interface";

import { admitEffectTransport } from "./admitEffectTransport";

export function materializeCompiledEffects(
  props: IAutoMovieMaterializeCompiledEffects.IProps,
): IAutoMovieCompiledEffect[] {
  return [...props.cues]
    .sort(
      (left: IAutoMovieShotEffectCue, right: IAutoMovieShotEffectCue): number =>
        AutoMovieGeometryText.compareCodeUnits(left.id, right.id),
    )
    .flatMap((cue: IAutoMovieShotEffectCue): IAutoMovieCompiledEffect[] => {
      const zone: IAutoMovieWorldEffectZone | undefined =
        props.world.effectZones.find(
          (candidate: IAutoMovieWorldEffectZone): boolean =>
            candidate.id === cue.zone,
        );
      const recipe: IAutoMovieEffectRecipe | undefined =
        zone === undefined
          ? undefined
          : props.world.effectRecipes.find(
              (candidate: IAutoMovieEffectRecipe): boolean =>
                candidate.id === zone.recipe,
            );
      if (zone === undefined || recipe === undefined) return [];
      admitEffectTransport(recipe);
      const seedDigest: string = AutoMovieGeometryRenderTarget.autoMovieRenderDigest(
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
      return [
        {
          ...core,
          digest: AutoMovieGeometryRenderTarget.autoMovieRenderDigest(AutoMovieGeometryCanonicalJson.canonicalize(core)),
        },
      ];
    });
}
