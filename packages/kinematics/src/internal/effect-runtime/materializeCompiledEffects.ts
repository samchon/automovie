import {
  AutoMovieGeometryCanonicalJson,
  AutoMovieGeometryText,
  AutoMovieGeometryTextDigest,
} from "@automovie/geometry";
import type {
  IAutoMovieCompiledEffect,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRegistry,
  IAutoMovieEffectRecipe,
  IAutoMovieMaterializeCompiledEffects,
  IAutoMovieResult,
  IAutoMovieShotEffectCue,
  IAutoMovieWorldEffectZone,
} from "@automovie/interface";

import { motionFinding } from "../motion/motionFinding";
import { ASSUMED_TOLERANCE } from "../staged-answers/ASSUMED_TOLERANCE";
import { admitEffectTransport } from "./admitEffectTransport";

/** Bind each cue on its own, so that one without a stream leaves the others theirs. */
export function materializeCompiledEffects(
  props: IAutoMovieMaterializeCompiledEffects.IProps,
): IAutoMovieResult<IAutoMovieCompiledEffect[], IAutoMovieCompilerFinding> {
  const errors: IAutoMovieCompilerFinding[] = [];
  function tell(
    segments: readonly (string | number)[],
    value: IAutoMovieCompilerRegistry.IRelative<string>["value"],
    expected: string,
    reason: string,
  ): null {
    errors.push(
      motionFinding(
        "motion.effects",
        "parameter",
        segments,
        value,
        expected,
        reason,
        `Provide ${expected}.`,
      ),
    );
    return null;
  }
  const { fixedStepSeconds } = props;
  const stepSeconds: number = fixedStepSeconds > 0
    ? fixedStepSeconds
    : ASSUMED_TOLERANCE.time;
  if (stepSeconds !== fixedStepSeconds)
    tell(
      ["fixedStepSeconds"],
      fixedStepSeconds,
      "a finite step above zero",
      `Fixed step ${fixedStepSeconds} is out of range; using ${ASSUMED_TOLERANCE.time} s.`,
    );
  const zones = index(props.world.effectZones);
  const recipes = index(props.world.effectRecipes);
  const seen = new Set<string>();
  const effects: IAutoMovieCompiledEffect[] = props.cues
    .flatMap((cue, i) => bind(cue, i) ?? [])
    .sort((left, right) => AutoMovieGeometryText.compareCodeUnits(left.id, right.id));
  return errors.length > 0
    ? { success: false, value: effects, errors }
    : { success: true, value: effects };

  function bind(
    cue: IAutoMovieShotEffectCue,
    i: number,
  ): IAutoMovieCompiledEffect | null {
    if (seen.has(cue.id))
      return tell(["cues", i, "id"], cue.id, "an id of its own for each cue", `An earlier cue is named "${cue.id}" and keeps the name.`);
    seen.add(cue.id);
    const zone = zones.get(cue.zone);
    if (!zone)
      return tell(["cues", i, "zone"], cue.zone, "the id of one effect zone", `${zone === null ? "Several effect zones are" : "No effect zone is"} named "${cue.zone}", so cue "${cue.id}" has no place.`);
    const recipe = recipes.get(zone.recipe);
    if (!recipe)
      return tell(["cues", i, "zone"], cue.zone, "a zone with the id of one effect recipe", `${recipe === null ? "Several effect recipes are" : "No effect recipe is"} named "${zone.recipe}", which zone "${zone.id}" of cue "${cue.id}" asks for.`);
    // Subtracting opposite cue bounds can overflow before the intensity is interpolated.
    if (cue.end <= cue.start || cue.end - cue.start === Infinity)
      return tell(["cues", i, "end"], cue.end <= cue.start ? cue.end : null, "a positive cue duration in seconds", `Cue "${cue.id}" has no usable duration from ${cue.start} to ${cue.end}.`);
    const admitted: admitEffectTransport.IResult = admitEffectTransport(
      recipe,
      "motion.effects",
      ["cues", i, "recipe"],
    );
    errors.push(...admitted.findings);
    return streamOf(props, cue, zone, admitted.recipe, stepSeconds);
  }
}

/** The rows by id. An id of several rows names none of them. */
function index<T extends { id: string }>(
  rows: readonly T[],
): Map<string, T | null> {
  const result = new Map<string, T | null>();
  for (const item of rows)
    result.set(item.id, result.has(item.id) ? null : item);
  return result;
}

function streamOf(
  props: IAutoMovieMaterializeCompiledEffects.IProps,
  cue: IAutoMovieShotEffectCue,
  zone: IAutoMovieWorldEffectZone,
  recipe: IAutoMovieEffectRecipe,
  fixedStepDuration: number,
): IAutoMovieCompiledEffect {
  const seedDigest: string = AutoMovieGeometryTextDigest.sha256(
    AutoMovieGeometryCanonicalJson.canonicalize(
      props.type === "shot"
        ? {
            protocol: "automovie.effect-stream.v1",
            shot: props.shot,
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
    fixedStepDuration,
  };
  return {
    ...core,
    digest: AutoMovieGeometryTextDigest.sha256(
      AutoMovieGeometryCanonicalJson.canonicalize(core),
    ),
  };
}
