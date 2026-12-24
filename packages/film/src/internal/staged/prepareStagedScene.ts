import type {
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironment,
  IAutoMovieStagedSample,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieKinematicsMotionNaming,
  AutoMovieKinematicsMotionPlaying,
} from "@automovie/kinematics";

import type { IBinding } from "../binding/IBinding";
import type { IFilmResult } from "../binding/IFilmResult";
import { focusMarks } from "../camera/focusMarks";
import type { frameInputs } from "../camera/frameInputs";
import type { IFindings } from "../diagnostics/IFindings";
import { causedFinding } from "../diagnostics/causedFinding";
import { conclude } from "../diagnostics/conclude";
import { filmFinding } from "../diagnostics/filmFinding";
import { filmPath } from "../diagnostics/filmPath";
import { gather } from "../diagnostics/gather";
import { placementMatches } from "../reader/placementMatches";
import type { ICameraLinks } from "./ICameraLinks";
import type { IStagedFeature } from "./IStagedFeature";
import type { IStagedScene } from "./IStagedScene";
import { prepareCameraLinks } from "./prepareCameraLinks";
import { resolveFeature } from "./resolveFeature";

/**
 * Compile the staging of a scene and find everything that a shot names in it.
 *
 * All names are looked up here, so that no frame searches for one. Every name
 * that does not exist is reported at once, where the author wrote it, and the
 * scene goes on without it. A motion that is not all as declared is played: the
 * binding of the shot has told what differs. Null remains where there is no motion.
 *
 * @param placements What stands in the environment of the scene.
 * @param radius Metres that the camera keeps free, or null when nobody asks for
 *   a distance.
 */
export function prepareStagedScene(
  request: Pick<IAutoMovieCompilerRequest, "staging">,
  { shot, staging }: { readonly shot: IBinding["shot"]; readonly staging: IBinding.IStaging },
  inputs: Pick<ReturnType<typeof frameInputs>, "points" | "regions">,
  placements: readonly IAutoMovieEnvironment.IPlacement[],
  radius: number | null,
): IFilmResult<IStagedScene, IStagedScene | null> {
  const { selection, tolerance, replaces } = staging;
  const compiled: ReturnType<typeof request.staging.compile> = request.staging.compile(
    { staging: selection },
  );
  if (!compiled.value) return { success: false, value: null, errors: (compiled.success ? [] : compiled.errors).map((
    cause,
  ) =>
    causedFinding("film.prepare", cause.kind === "stale" ? "stale" : "service", ["scene", "staging"], selection.id, cause)) };
  const { motion, report } = compiled.value;
  const named: ReturnType<typeof AutoMovieKinematicsMotionNaming.index> = AutoMovieKinematicsMotionNaming.index(
    { motion },
  );
  const played: ReturnType<typeof AutoMovieKinematicsMotionPlaying.prepare> = AutoMovieKinematicsMotionPlaying.prepare(
    { motion },
  );
  if (!named.success || !played.success) return { success: false, value: null,
    errors: [named, played].flatMap((result) => result.success ? [] : result.errors).map((
      { expected, reason, fix, value },
    ) =>
      filmFinding("film.prepare", "service", ["scene", "staging"], value, expected, reason, fix)) };
  const { value: names } = named;
  const { value: player } = played;

  const told: IFindings = { errors: [], warnings: [] };
  const features: Map<object, IStagedFeature> = new Map();
  function resolve(key: object, segments: readonly (string | number)[],
    frame: Parameters<typeof resolveFeature>[2], offset: IAutoMovieVector3 | undefined): void {
    const found: IFilmResult<IStagedFeature> = resolveFeature(
      motion,
      names,
      frame,
      offset,
    );
    if (found.success) features.set(key, found.value);
    else for (const error of found.errors)
      told.errors.push({ ...error, segments, path: filmPath(segments) });
  }
  const places: Map<object, readonly (string | number)[]> = new Map();
  for (const [i, { id }] of shot.subjects.entries())
    for (const key of inputs.regions.get(id) ??
      [])
      places.set(key, ["subjects", i]);
  for (const mark of focusMarks(shot.focus)) places.set(mark, ["focus"]);
  if (shot.clearance.type === "push")
    places.set(shot.clearance.safe, ["clearance", "safe"]);
  for (const [key, { frame, offset }] of inputs.points)
    resolve(key, places.get(key) ?? ["placement"], frame, offset);
  for (const [i, { predicates = [] }] of (shot.events ?? []).entries())
    for (const [j, fact] of predicates.entries())
      for (
        const selector of
        fact.kind === "distance" ? [fact.from, fact.to] : fact.kind === "position" ? [fact.subject] : []
      )
        if (selector.kind === "feature")
          resolve(selector, ["events", i, "predicates", j], selector.frame, selector.offset);

  const placed: Map<string, IAutoMovieEnvironment.IPlacement> = new Map();
  for (const [body, { path, iterations }] of replaces) {
    const found: IAutoMovieEnvironment.IPlacement | undefined =
      placements.find((item): boolean =>
        placementMatches(item, { type: "placement", path, iterations }),
      );
    if (found) placed.set(body, found);
    else told.errors.push(filmFinding("film.prepare", "edit", ["scene", "staging"], [...path, ...iterations].join("/"),
      "A placement of the environment of the scene",
      `The body "${body}" stands for a placement that the environment does not have.`,
      "Name an existing placement with its passes, or leave the body to stand for itself."));
  }
  const links: ICameraLinks | null = radius === null
    ? null
    : gather(told, prepareCameraLinks(motion, radius, tolerance));
  return conclude<IStagedScene | null>(
    {
      motion,
      report,
      tolerance,
      names,
      features,
      placed,
      links,
      read: (second, side, rates): IAutoMovieStagedSample =>
        player.read({
          second,
          ...(side ? { side } : {}),
          ...(rates ? { rates } : {}),
        }),
      loads: (second, side): ReturnType<IStagedScene["loads"]> =>
        request.staging.loads({ staging: selection, second, side }),
    },
    told,
  );
}
