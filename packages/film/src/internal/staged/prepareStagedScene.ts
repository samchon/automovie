import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentCollisionWorld,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagedMotion,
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
  if (!named.success || !prepared.success || !followed.value) return { success: false, value: null,
    errors: [named, prepared, followed].flatMap((result) => result.success ? [] : result.errors).map((
      { expected, reason, fix, value },
    ) =>
      filmFinding("film.prepare", "service", ["scene", "staging"], value, expected, reason, fix)) };
  const { value: names } = named;
  const { value: player } = prepared;
  const { value: follower } = followed;

  const told: IFindings = { errors: [], warnings: [] };
  function tell(
    { expected, reason, fix, value, segments, severity }: IAutoMovieCompilerRegistry.IRelative<string>,
  ): void {
    const [, index, ...inside] = segments;
    const key: object | undefined = typeof index === "number"
      ? keys[index]
      : undefined;
    const at: readonly (string | number)[] = key === undefined
      ? ["scene", "staging"]
      : [...(places.get(key) ?? ["placement"]), ...inside];
    (severity === "warning" ? told.warnings : told.errors).push({
      ...filmFinding("film.prepare", "framing", at, value, expected, reason, fix),
      ...(severity ? { severity } : {}),
    });
  }
  for (const error of followed.success ? [] : followed.errors) tell(error);
  for (const warning of followed.warnings ?? []) tell(warning);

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
  for (const [body, { path, iterations, from }] of replaces) {
    const found: IAutoMovieEnvironment.IPlacement | undefined =
      placements.find((item): boolean =>
        placementMatches(item, { path, iterations }),
      );
    if (found) {
      placed.set(body, found);
      if (from === undefined) {
        unconditionalPlaced.set(body, found);
      } else {
        const bodyIndex: number | undefined = names.bodies.get(body);
        const resolvedFrom: number = resolveReplacementTakeover(
          motion,
          bodyIndex,
          from,
        );
        if (bodyIndex !== undefined && resolvedFrom < Infinity) {
          timedReplaces.set(found.id, {
            placement: found,
            bodyId: body,
            bodyIndex,
            from: resolvedFrom,
          });
          timedObstacles.set(found.id, { body: bodyIndex, from: resolvedFrom });
        }
      }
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
      read: (second, side, rates): IAutoMovieStagedSample =>
        player.read({
          second,
          ...(side ? { side } : {}),
          ...(rates ? { rates } : {}),
        }),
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

function resolveInstantRefSeconds(
  motion: Pick<IAutoMovieStagedMotion, "instants" | "events">,
  ref: IAutoMovieInstantReference,
): number | null {
  if (ref.type === "instant") {
    const cleanId: string = ref.id.replace(/^(?:\.\.\/)+/u, "");
    const matches = motion.instants.filter(
      (item): boolean => item.statement.path.at(-1) === cleanId,
    );
    const chosen =
      ref.pass !== undefined
        ? matches.find(
            (item): boolean =>
              item.statement.passes.at(-1) === ref.pass ||
              (ref.pass! < 0 &&
                item.statement.passes.at(-1) ===
                  matches.length + ref.pass!),
          )
        : matches[0];
    if (chosen === undefined || chosen.second === null) return null;
    const offset: number = typeof ref.offset === "number" ? ref.offset : 0;
    return chosen.second + offset;
  }
  if (ref.type === "edge") {
    const cleanId: string = ref.statement.replace(/^(?:\.\.\/)+/u, "");
    const matches = motion.events.filter(
      (item): boolean =>
        item.kind === ref.side && item.statement.path.at(-1) === cleanId,
    );
    const chosen =
      ref.pass !== undefined
        ? matches.find(
            (item): boolean => item.statement.passes.at(-1) === ref.pass,
          )
        : matches[0];
    if (chosen === undefined || chosen.second === null) return null;
    const offset: number = typeof ref.offset === "number" ? ref.offset : 0;
    return chosen.second + offset;
  }
  // ref.type === "between"
  const a: number | null = resolveInstantRefSeconds(motion, ref.from);
  const b: number | null = resolveInstantRefSeconds(motion, ref.to);
  if (a === null || b === null || typeof ref.share !== "number") return null;
  const denom: number = typeof ref.of === "number" && ref.of > 0 ? ref.of : 1;
  return a + ((b - a) * ref.share) / denom;
}

/**
 * Resolve one takeover instant on the staging clock for a timed replacement
 * (`replaces.from`), preferring the declared instant reference and falling back
 * to the replacing body's first `exists` start (#9052).
 */
function resolveReplacementTakeover(
  motion: Pick<IAutoMovieStagedMotion, "instants" | "events" | "bodies">,
  bodyIndex: number | undefined,
  from: IAutoMovieInstantReference,
): number {
  const byRef: number | null = resolveInstantRefSeconds(motion, from);
  if (byRef !== null) return byRef;
  if (bodyIndex !== undefined) {
    const body = motion.bodies[bodyIndex];
    const start: number | undefined = body?.exists?.[0]?.start;
    if (typeof start === "number") return start;
  }
  return Infinity;
}
