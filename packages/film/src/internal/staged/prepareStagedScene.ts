import { AutoMovieGeometryEnvironment } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentCollisionWorld,
  IAutoMovieFrameReference,
  IAutoMoviePartSpace,
  IAutoMovieStagedSample,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsFramePlaying } from "@automovie/kinematics";

import type { IBinding } from "../binding/IBinding";
import type { IFilmResult } from "../binding/IFilmResult";
import type { ICameraSample } from "../camera/ICameraSample";
import { environmentRegionPoints } from "../camera/environmentRegionPoints";
import { focusMarks } from "../camera/focusMarks";
import type { frameInputs } from "../camera/frameInputs";
import type { IFindings } from "../diagnostics/IFindings";
import { causedFinding } from "../diagnostics/causedFinding";
import { conclude } from "../diagnostics/conclude";
import { filmFinding } from "../diagnostics/filmFinding";
import { gather } from "../diagnostics/gather";
import { placementMatches } from "../reader/placementMatches";
import { restObstacles } from "../reader/restObstacles";
import type { ICameraLinks } from "./ICameraLinks";
import type { IStagedScene } from "./IStagedScene";
import type { IStages } from "./IStages";
import { prepareCameraLinks } from "./prepareCameraLinks";

/**
 * Play the compiled staging of a scene and follow every frame that a shot names in it.
 *
 * All names are looked up here, so that no instant searches for one. Every name
 * that does not exist is reported at once, where the author wrote it, and the
 * scene goes on without it. A motion that is not all as declared is played: the
 * binding of the shot has told what differs. Null remains where the motion cannot
 * be played.
 *
 * @param stages What this scene shares with the other shots that play it.
 * @param placements What stands in the environment of the scene.
 * @param room Metres that the camera keeps free around itself, and how to read what
 *   stands still in the environment. Null when nobody asks for a distance.
 */
export function prepareStagedScene(
  request: Pick<IAutoMovieCompilerRequest, "staging">,
  stages: Pick<IStages, "motion">,
  { shot, staging }: { readonly shot: IBinding["shot"]; readonly staging: IBinding.IPlayed },
  inputs: Pick<ReturnType<typeof frameInputs>, "frames" | "regions"> &
    Partial<Pick<ReturnType<typeof frameInputs>, "environmentTargets">>,
  placements: readonly IAutoMovieEnvironment.IPlacement[],
  room: {
    readonly radius: number;
    readonly world: () => IFilmResult<IAutoMovieEnvironmentCollisionWorld, IAutoMovieEnvironmentCollisionWorld | null>;
  } | null,
  resolveEnvironmentPoints?: (
    path: readonly [string, ...string[]],
  ) => readonly IAutoMovieVector3[] | null,
  space?: IAutoMoviePartSpace,
): IFilmResult<IStagedScene, IStagedScene | null> {
  const { tolerance, replaces, grounds, asked: played, compiled } = staging;
  const { report } = compiled;
  const { whole: motion, names: named, player: prepared, playerFor }: IStages.IMotion = stages.motion(
    compiled.motion,
  );

  // The place of each asked frame in the shot, by the object that states it.
  const places: Map<object, readonly (string | number)[]> = new Map();
  for (const [i, { id }] of shot.subjects.entries())
    for (const [j, frame] of (inputs.regions.get(id) ?? []).entries())
      places.set(frame, ["subjects", i, "frames", j]);
  for (const mark of focusMarks(shot.focus)) places.set(mark, ["focus"]);
  if (shot.clearance.type === "push")
    places.set(shot.clearance.safe, ["clearance", "safe"]);
  const asked: Map<object, IAutoMovieFrameReference> = new Map(inputs.frames);
  for (const [i, { predicates = [] }] of (shot.events ?? []).entries())
    for (const [j, fact] of predicates.entries())
      for (
        const selector of
        fact.kind === "distance" ? [fact.from, fact.to] : fact.kind === "position" ? [fact.subject] : []
      )
        if (selector.kind === "feature") {
          asked.set(selector, selector.frame);
          places.set(selector, ["events", i, "predicates", j]);
        }
  const keys: readonly object[] = [...asked.keys()];

  const followed: ReturnType<typeof AutoMovieKinematicsFramePlaying.prepare> = AutoMovieKinematicsFramePlaying.prepare(
    { motion, frames: [...asked.values()], tolerance: tolerance.distance },
  );
  const told: IFindings = { errors: [], warnings: [] };
  for (const result of [named, prepared])
    for (const cause of [...(result.success ? [] : result.errors), ...(result.warnings ?? [])])
      (cause.severity === "warning" ? told.warnings : told.errors).push(
        causedFinding("film.prepare", "service", ["scene", "staging"], cause.value, cause),
      );
  function tell(
    cause: IAutoMovieCompilerRegistry.IRelative<string>,
  ): void {
    const { value, segments, severity } = cause;
    const [, index, ...inside] = segments;
    const key: object | undefined = typeof index === "number"
      ? keys[index]
      : undefined;
    const at: readonly (string | number)[] = key === undefined
      ? ["scene", "staging"]
      : [...(places.get(key) ?? ["placement"]), ...inside];
    (severity === "warning" ? told.warnings : told.errors).push(
      causedFinding("film.prepare", "framing", at, value, cause),
    );
  }
  for (const error of followed.success ? [] : followed.errors) tell(error);
  for (const warning of followed.warnings ?? []) tell(warning);
  if (!named.value || !prepared.value || !followed.value)
    return conclude<IStagedScene | null>(null, told);
  const { value: names } = named;
  const { value: player } = prepared;
  const { value: follower } = followed;

  const placed: Map<string, IAutoMovieEnvironment.IPlacement> = new Map();
  const unconditionalPlaced: Map<string, IAutoMovieEnvironment.IPlacement> =
    new Map();
  const timedReplaces: Map<
    string,
    {
      readonly placement: IAutoMovieEnvironment.IPlacement;
      readonly bodyId: string;
      readonly bodyIndex: number;
      readonly from: number;
    }
  > = new Map();
  const timedObstacles: Map<
    string,
    { readonly body: number; readonly from: number }
  > = new Map();
  const pickups = new Map<number, number | null>();
  let resolvePath: ReturnType<typeof AutoMovieGeometryEnvironment.prepareReplacementPaths> | undefined;
  for (const [body, replacement] of replaces) {
    const { path, iterations, from } = replacement;
    let found = placements.find((item) => placementMatches(item, replacement));
    if (!found && space && iterations.length) {
      resolvePath ??= AutoMovieGeometryEnvironment.prepareReplacementPaths(space);
      const occurrence = resolvePath(replacement);
      found = placements.find((item) => placementMatches(item, { path: occurrence, iterations }));
    }
    if (found) {
      if (from === undefined) {
        unconditionalPlaced.set(body, found);
      } else {
        const bodyIndex: number | undefined = names.bodies.get(body);
        const resolvedFrom = bodyIndex === undefined ? undefined : motion.bodies[bodyIndex]?.pickup;
        if (bodyIndex !== undefined) pickups.set(bodyIndex, resolvedFrom ?? null);
        if (bodyIndex === undefined || resolvedFrom === undefined) {
          told.errors.push(filmFinding("film.prepare", "edit", ["scene", "staging"], body,
            "A pickup second resolved on the staging clock",
            "The motion has no solved pickup for this placement. Its rest shape remains.",
            "Resolve the body's replaces.from in this staging."));
          continue;
        } else {
          timedReplaces.set(found.id, {
            placement: found,
            bodyId: body,
            bodyIndex,
            from: resolvedFrom,
          });
          timedObstacles.set(found.id, { body: bodyIndex, from: resolvedFrom });
        }
      }
      placed.set(body, found);
    }
    else told.errors.push(filmFinding("film.prepare", "edit", ["scene", "staging"], [...path, ...iterations].join("/"),
      "A placement of the environment of the scene",
      `The body "${body}" stands for a placement that the environment does not have.`,
      "Name an existing placement with its passes, or leave the body to stand for itself."));
  }
  // Most shots only look, so the first question for a distance prepares what is in the way.
  let known: ReturnType<IStagedScene["links"]> | undefined;
  function links(): ReturnType<IStagedScene["links"]> {
    if (known) return known;
    const said: IFindings = { errors: [], warnings: [] };
    const world: IAutoMovieEnvironmentCollisionWorld | null = room &&
      gather(said, room.world());
    // Unconditional replacements leave static rest obstacles; timed replacements keep
    // their static obstacle until the single resolved takeover instant (#9052).
    known = conclude<ICameraLinks | null>(room && gather(said, prepareCameraLinks(motion, {
      radius: room.radius,
      tolerance,
      obstacles: world ? restObstacles(world, unconditionalPlaced) : [],
      left: world ? grounds : new Set(),
      ...(timedObstacles.size > 0 ? { timedObstacles } : {}),
    })), said);
    return known;
  }

  const hasEnvironmentTargets: boolean =
    (inputs.environmentTargets?.size ?? 0) > 0;
  const envLookup:
    | ((path: readonly [string, ...string[]]) => readonly IAutoMovieVector3[] | null)
    | null =
    resolveEnvironmentPoints ??
    (hasEnvironmentTargets && placements.length > 0
      ? environmentRegionPoints({ placements })
      : null);
  const numbers: ReadonlyMap<object, number> = new Map(
    keys.map((key, i) => [key, i]),
  );
  function follow(second: number, side?: AutoMovieCompilerSide): ICameraSample {
    let frames: ReturnType<typeof follower.read> | null = null;
    return {
      filmSecond: second,
      ...(side ? { side } : {}),
      place: (key) => {
        const number: number | undefined = numbers.get(key);
        if (number === undefined) return null;
        frames ??= follower.read({ second, ...(side ? { side } : {}) });
        return frames[number]?.at.position ?? null;
      },
      ...(envLookup ? { environmentPoints: envLookup } : {}),
    };
  }
  // Few films ask for loads, so the first question prepares them.
  let borne: ReturnType<typeof request.staging.prepareLoads> | undefined;
  return conclude<IStagedScene | null>(
    {
      motion,
      report,
      tolerance,
      names,
      playerFor,
      placed,
      ...(timedReplaces.size > 0 ? { timedReplaces } : {}),
      links,
      follow,
      read: (second, side, rates): IAutoMovieStagedSample => {
        const sample = player.read({
          second,
          ...(side ? { side } : {}),
          ...(rates ? { rates } : {}),
        });
        // The solver may need a body's trajectory before its placement changes hands.
        let bodies: IAutoMovieStagedSample["bodies"][number][] | undefined;
        for (const [index, pickup] of pickups) {
          if (pickup !== null && (side === "left" ? second > pickup : second >= pickup)) continue;
          if (sample.bodies[index]?.type !== "present") continue;
          bodies ??= [...sample.bodies];
          bodies[index] = { type: "absent" };
        }
        return bodies ? { ...sample, bodies } : sample;
      },
      loads: (second, side): ReturnType<IStagedScene["loads"]> => {
        borne ??= request.staging.prepareLoads(played);
        return borne.success
          ? { ...borne, value: borne.value.read({ second, side }) }
          : {
              ...borne,
              value: borne.value && borne.value.read({ second, side }),
            };
      },
    },
    told,
  );
}
