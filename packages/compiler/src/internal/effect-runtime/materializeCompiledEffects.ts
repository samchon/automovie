import {
  AutoMovieGeometryCanonicalJson,
  AutoMovieGeometryText,
  AutoMovieGeometryTextDigest,
} from "@automovie/geometry";
import type {
  IAutoMovieCompiledEffect,
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRegistry,
  IAutoMovieEffectRecipe,
  IAutoMovieMaterializeCompiledEffects,
  IAutoMovieResult,
  IAutoMovieShotEffectCue,
  IAutoMovieWorldEffectZone,
} from "@automovie/interface";

import { motionFinding } from "../motion/motionFinding";
import { DEFAULT_EFFECT_STEP } from "./DEFAULT_EFFECT_STEP";
import { admitEffectTransport } from "./admitEffectTransport";
import { cloneEffectRecipe } from "./cloneEffectRecipe";

type RawZone =
  | IAutoMovieWorldEffectZone
  | IAutoMovieMaterializeCompiledEffects.IZoneFromPlace;

type PlacePlacement = IAutoMovieCompiledEnvironment["placements"][number];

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
    : DEFAULT_EFFECT_STEP;
  if (stepSeconds !== fixedStepSeconds)
    tell(
      ["fixedStepSeconds"],
      fixedStepSeconds,
      "a finite step above zero",
      `Fixed step ${fixedStepSeconds} is out of range; using ${DEFAULT_EFFECT_STEP} s.`,
    );
  const zones = index<RawZone>(props.zones);
  const recipes = index<IAutoMovieEffectRecipe>(props.recipes);
  let placementsByKey: Map<string, PlacePlacement | null> | undefined;
  const resolvePlacement = (key: string): PlacePlacement | null | undefined => {
    if (placementsByKey === undefined) {
      placementsByKey = new Map();
      for (const placement of props.place?.placements ?? []) {
        const prevId = placementsByKey.get(placement.id);
        placementsByKey.set(
          placement.id,
          prevId === undefined || prevId === placement ? placement : null,
        );
        if (placement.entryId !== placement.id) {
          const prevEntry = placementsByKey.get(placement.entryId);
          placementsByKey.set(
            placement.entryId,
            prevEntry === undefined || prevEntry === placement ? placement : null,
          );
        }
      }
    }
    return placementsByKey.get(key);
  };
  const admittedRecipes = new Map<string, admitEffectTransport.IResult>();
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
    const rawZone = zones.get(cue.zone);
    if (!rawZone)
      return tell(["cues", i, "zone"], cue.zone, "the id of one effect zone", `${rawZone === null ? "Several effect zones are" : "No effect zone is"} named "${cue.zone}", so cue "${cue.id}" has no place.`);
    let zone: IAutoMovieWorldEffectZone;
    if ("bounds" in rawZone) {
      zone = rawZone;
    } else {
      const matched = resolvePlacement(rawZone.placement);
      if (!matched || matched.bounds === null)
        return tell(
          ["cues", i, "zone"],
          cue.zone,
          "a zone bound to one placement with bounds in place",
          `${matched === null ? "Several placements match" : matched === undefined ? "No placement matches" : "Placement has no bounds for"} "${rawZone.placement}", which zone "${rawZone.id}" of cue "${cue.id}" asks for.`,
        );
      zone = {
        id: rawZone.id,
        recipe: rawZone.recipe,
        seed: rawZone.seed,
        bounds: matched.bounds,
      };
    }
    const recipe = recipes.get(zone.recipe);
    if (!recipe)
      return tell(["cues", i, "zone"], cue.zone, "a zone with the id of one effect recipe", `${recipe === null ? "Several effect recipes are" : "No effect recipe is"} named "${zone.recipe}", which zone "${zone.id}" of cue "${cue.id}" asks for.`);
    // Subtracting opposite cue bounds can overflow before the intensity is interpolated.
    if (cue.end <= cue.start || cue.end - cue.start === Infinity)
      return tell(["cues", i, "end"], cue.end <= cue.start ? cue.end : null, "a positive cue duration in seconds", `Cue "${cue.id}" has no usable duration from ${cue.start} to ${cue.end}.`);
    // Admit each unique recipe once per materialization call and re-prefix its findings per cue.
    let admitted: admitEffectTransport.IResult | undefined = admittedRecipes.get(recipe.id);
    if (admitted === undefined) {
      admitted = admitEffectTransport(recipe, "motion.effects", []);
      admittedRecipes.set(recipe.id, admitted);
    }
    for (let k: number = 0; k < admitted.findings.length; ++k) {
      const finding: IAutoMovieCompilerFinding = admitted.findings[k]!;
      errors.push({
        ...finding,
        segments: ["cues", i, "recipe", ...finding.segments],
      });
    }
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

function cloneBounds(
  bounds: IAutoMovieWorldEffectZone["bounds"],
): IAutoMovieWorldEffectZone["bounds"] {
  return {
    min: { x: bounds.min.x, y: bounds.min.y, z: bounds.min.z },
    max: { x: bounds.max.x, y: bounds.max.y, z: bounds.max.z },
  };
}

function cloneIntensity(
  intensity: IAutoMovieShotEffectCue["intensity"],
): IAutoMovieShotEffectCue["intensity"] {
  return { from: intensity.from, to: intensity.to };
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
    bounds: cloneBounds(zone.bounds),
    seed: Number.parseInt(seedDigest.slice(7, 20), 16),
    recipe: cloneEffectRecipe(recipe),
    start: cue.start,
    end: cue.end,
    intensity: cloneIntensity(cue.intensity),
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
