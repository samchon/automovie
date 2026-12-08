import type {
  IAutoMovieCompiledEffect,
  IAutoMovieCompiledFilmEffect,
  IAutoMovieEffectRecipe,
  IAutoMovieFilmTimeline,
  IAutoMovieMaterializeProductionFilmEffects,
  IAutoMovieProductionFrameRate,
  IAutoMovieShotEffectCue,
  IAutoMovieShotEffectFilmInterval,
  IAutoMovieWorldEffectZone,
} from "@automovie/interface";

import { AutoMovieEngineFilmEffectRuntimeError } from "../../effectRuntime/AutoMovieEngineFilmEffectRuntimeError";
import { AutoMovieEngineProduction } from "../../film/AutoMovieEngineProduction";
import { AutoMovieEngineRenderTarget } from "../../render/AutoMovieEngineRenderTarget";
import { AutoMovieEngineCanonicalJson } from "../../text/AutoMovieEngineCanonicalJson";
import { admitShotIntervals } from "./admitShotIntervals";
import { admitUniqueFilmEffectIds } from "./admitUniqueFilmEffectIds";
import { materializeCompiledEffects } from "./materializeCompiledEffects";
import { productionFilmEffectFrameRate } from "./productionFilmEffectFrameRate";
import { sortProductionFilmEffectCues } from "./sortProductionFilmEffectCues";
import { validateFilmEffectCue } from "./validateFilmEffectCue";
import { validateProductionFilmEffectIdentity } from "./validateProductionFilmEffectIdentity";

export function materializeProductionFilmEffects(
  props: IAutoMovieMaterializeProductionFilmEffects.IProps,
): IAutoMovieCompiledFilmEffect[] {
  validateProductionFilmEffectIdentity(props.identity);
  const frameRate: IAutoMovieProductionFrameRate =
    productionFilmEffectFrameRate(props.frameRate, "film-effect-input-invalid");
  admitUniqueFilmEffectIds(
    props.world.effectRecipes,
    "recipe",
    (value: IAutoMovieEffectRecipe): string => value.id,
  );
  admitUniqueFilmEffectIds(
    props.world.effectZones,
    "zone",
    (value: IAutoMovieWorldEffectZone): string => value.id,
  );
  const shotIntervals: readonly IAutoMovieShotEffectFilmInterval[] =
    admitShotIntervals(props.shotEffects ?? []);
  const cues: IAutoMovieFilmTimeline["tracks"]["effects"] =
    sortProductionFilmEffectCues(props.effects);
  const cueIds: Set<string> = new Set();
  for (const [place, cue] of cues.entries()) {
    validateFilmEffectCue(cue);
    const id: string = cue.id;
    if (cueIds.has(id))
      throw new AutoMovieEngineFilmEffectRuntimeError(
        "film-effect-input-invalid",
        `Film effect cue id "${id}" must be unique.`,
      );
    cueIds.add(id);
    const zone: IAutoMovieWorldEffectZone | undefined =
      props.world.effectZones.find(
        (candidate: IAutoMovieWorldEffectZone): boolean =>
          candidate.id === cue.zone,
      );
    if (zone === undefined)
      throw new AutoMovieEngineFilmEffectRuntimeError(
        "film-effect-zone-missing",
        `Film effect cue "${cue.id}" references missing world zone "${cue.zone}".`,
      );
    if (
      props.world.effectRecipes.some(
        (candidate: IAutoMovieEffectRecipe): boolean =>
          candidate.id === zone.recipe,
      ) === false
    )
      throw new AutoMovieEngineFilmEffectRuntimeError(
        "film-effect-recipe-missing",
        `Film effect cue "${cue.id}" uses zone "${zone.id}" whose recipe "${zone.recipe}" is missing.`,
      );
    const endFrame: number = cue.startFrame + cue.durationFrames;
    const latest: IAutoMovieFilmTimeline["tracks"]["effects"][number] | undefined =
      cues
        .slice(0, place)
        .reverse()
        .find(
          (earlier: IAutoMovieFilmTimeline["tracks"]["effects"][number]): boolean =>
            earlier.zone === cue.zone,
        );
    if (
      latest !== undefined &&
      cue.startFrame < latest.startFrame + latest.durationFrames
    )
      throw new AutoMovieEngineFilmEffectRuntimeError(
        "film-effect-owner-conflict",
        `Film effect cues "${latest.id}" and "${cue.id}" both own zone "${cue.zone}" during frames ${cue.startFrame}..${Math.min(endFrame, latest.startFrame + latest.durationFrames)}.`,
      );
    const conflict: IAutoMovieShotEffectFilmInterval | undefined =
      shotIntervals.find(
        (candidate: IAutoMovieShotEffectFilmInterval): boolean =>
          candidate.zone === cue.zone &&
          candidate.startFrame < endFrame &&
          cue.startFrame < candidate.endFrame,
      );
    if (conflict !== undefined)
      throw new AutoMovieEngineFilmEffectRuntimeError(
        "film-effect-owner-conflict",
        `Film effect cue "${cue.id}" and shot effect cue "${conflict.cue}" on shot "${conflict.shot}" both own zone "${cue.zone}" during frames ${Math.max(cue.startFrame, conflict.startFrame)}..${Math.min(endFrame, conflict.endFrame)}.`,
      );
  }
  const streams: IAutoMovieCompiledEffect[] = materializeCompiledEffects({
    type: "film",
    world: props.world,
    fixedStepSeconds: frameRate.denominator / frameRate.numerator,
    seedOwner: {
      production: props.identity.production,
      film: props.identity.film,
    },
    cues: cues.map(
      (
        cue: IAutoMovieFilmTimeline["tracks"]["effects"][number],
      ): IAutoMovieShotEffectCue => ({
        id: cue.id,
        zone: cue.zone,
        start: AutoMovieEngineProduction.productionFrameBoundaryToSeconds({
          frame: cue.startFrame,
          frameRate,
        }),
        end: AutoMovieEngineProduction.productionFrameBoundaryToSeconds({
          frame: cue.startFrame + cue.durationFrames,
          frameRate,
        }),
        intensity: { from: cue.intensity, to: cue.intensity },
      }),
    ),
  });
  return cues.map(
    (
      cue: IAutoMovieFilmTimeline["tracks"]["effects"][number],
    ): IAutoMovieCompiledFilmEffect => {
      const core: Omit<IAutoMovieCompiledFilmEffect, "digest"> = {
        version: 1,
        owner: "film",
        clock: "timeline-frame",
        production: props.identity.production,
        film: props.identity.film,
        compileFingerprint: props.identity.compileFingerprint,
        editFingerprint: props.identity.editFingerprint,
        frameRate,
        startFrame: cue.startFrame,
        endFrame: cue.startFrame + cue.durationFrames,
        effect: streams.find(
          (stream: IAutoMovieCompiledEffect): boolean => stream.id === cue.id,
        )!,
      };
      return {
        ...core,
        digest: AutoMovieEngineRenderTarget.autoMovieRenderDigest(
          AutoMovieEngineCanonicalJson.canonicalize(core),
        ),
      };
    },
  );
}
