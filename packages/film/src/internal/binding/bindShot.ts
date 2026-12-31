import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedBody,
  IAutoMovieStagingCompilation,
} from "@automovie/interface";

import type { IFindings } from "../diagnostics/IFindings";
import { conclude } from "../diagnostics/conclude";
import { filmFinding } from "../diagnostics/filmFinding";
import { gather } from "../diagnostics/gather";
import { gatherCauses } from "../diagnostics/gatherCauses";
import type { IRatio } from "../edit-clock/IRatio";
import type { ISourceEvent } from "../edit-clock/ISourceEvent";
import { displayTime } from "../edit-clock/displayTime";
import { exactSeconds } from "../edit-clock/exactSeconds";
import { orderTime } from "../edit-clock/orderTime";
import { subtractTime } from "../edit-clock/subtractTime";
import { absentSpans } from "../staged/absentSpans";
import { namedBodies } from "../staged/namedBodies";
import { stagedBound } from "../staged/stagedBound";
import type { IBinding } from "./IBinding";
import type { ICompiledScene } from "./ICompiledScene";
import type { IFilmResult } from "./IFilmResult";
import type { IReportRead } from "./IReportRead";
import { gatherEarlier } from "./gatherEarlier";
import { resolveBound } from "./resolveBound";

/**
 * Join a shot with its compiled scene, and find its source on the clock of the staging.
 *
 * What the shot states wrongly is replaced by the nearest that can be drawn, or
 * left out, and told. Null remains where nothing plays, or where no length of the
 * shot can be found.
 *
 * @param read The declared shot, with what is wrong with it.
 * @param scene The scene of the shot. Null where the shot is.
 */
export function bindShot(
  read: IFilmResult<IBinding.IProjected, IBinding.IProjected | null>,
  scene: ICompiledScene | null,
  recordReport?: (read: IReportRead) => void,
): IFilmResult<IBinding, IBinding | null> {
  type IPath = readonly (string | number)[];
  const found: IFindings = { errors: [], warnings: [] };
  const projected: IBinding.IProjected | null = gather(found, read);
  if (!projected || !scene) return conclude<IBinding | null>(null, found);
  const { staging, shot } = projected;
  const { asked } = scene;
  gatherEarlier(found, scene);
  const result: IAutoMovieStagingCompilation | null = gatherCauses(
    found,
    "film.bind",
    { segments: ["scene", "staging"], value: staging.selection.id },
    scene.result,
  );
  if (!result) return conclude<IBinding | null>(null, found);
  const compiled: IAutoMovieStagingCompilation = result;
  function fault(path: IPath, value: unknown, reason: string): void {
    found.errors.push(
      filmFinding(
        "film.bind",
        "edit",
        path,
        value,
        "A unique address inside the scene",
        reason,
        "Use bodies of the staging and increasing source bounds, with distinct region and event ids.",
      ),
    );
  }
  const current: ICompiledScene = scene;
  let reported = false;
  function onReport(): void {
    if (reported || !current.reportRead) return;
    reported = true;
    recordReport?.(current.reportRead);
    gatherCauses(
      found,
      "film.bind",
      { segments: ["scene", "staging"], value: current.staging.id },
      current.reportRead.value,
    );
  }
  function resolve(
    bound: Parameters<typeof resolveBound>[0],
    path: IPath,
    instead: string,
  ): IRatio | null {
    const before: number = found.errors.length;
    const time: IRatio | null = resolveBound(
      bound,
      (moment): IFilmResult<number> => stagedBound(compiled, moment, current, onReport),
      (findings): void => {
        for (const { expected, reason, fix } of findings)
          found.errors.push(filmFinding("film.bind", "edit", path, bound, expected, `${reason} ${instead}`, fix));
      },
    );
    if (!time && found.errors.length === before)
      fault(path, bound, `Invalid or unrepresentable film instant. ${instead}`);
    return time;
  }

  const framed: Set<string> = new Set();
  const regions: Set<string> = new Set();
  const subjects: typeof shot.subjects = shot.subjects.map((region, i) => {
    if (regions.has(region.id))
      fault(["subjects", i, "id"], region.id, "Duplicate region. The first region of this id is framed.");
    regions.add(region.id);
    namedBodies(region.frames, framed);
    if (!region.frames.length && !region.environment?.length)
      fault(["subjects", i], region.id, "The region has no observation points.");
    for (const [j, envTarget] of (region.environment ?? []).entries()) {
      if (!envTarget.path.length)
        fault(
          ["subjects", i, "environment", j, "path"],
          envTarget.path,
          "Environment target path must contain at least one segment.",
        );
    }
    function zone(field: "hard" | "dead"): typeof region["hard"] {
      const box: typeof region["hard"] = region[field];
      if (!box || (box.left >= 0 && box.left <= box.right && box.right <= 1 &&
        box.top >= 0 && box.top <= box.bottom && box.bottom <= 1)) return box;
      fault(["subjects", i, field], box, "Invalid closed screen rectangle. The region is not held to it.");
      return null;
    }
    return { ...region, hard: zone("hard"), dead: zone("dead") };
  });

  const { interval } = compiled.motion;
  const reach: IAutoMovieMotionInterval | null = interval.start < interval.end
    ? interval
    : null;
  if (!reach)
    fault(["source"], staging.selection.id, "The staging has no length. The shot is taken as it is declared.");
  let start: IRatio | null = resolve(shot.source.start, ["source", "start"], "The shot begins with what plays in the scene.") ??
    (reach && exactSeconds(reach.start));
  let end: IRatio | null = resolve(shot.source.end, ["source", "end"], "The shot ends with what plays in the scene.") ??
    (reach && exactSeconds(reach.end));
  if (!start || !end) return conclude<IBinding | null>(null, found);
  let a: number = displayTime(start);
  let b: number = displayTime(end);
  // Reject reversed bounds or duration subtraction overflow.
  const ordered: boolean = a < b && b - a < Infinity;
  if (!ordered)
    fault(["source"], shot.source, `Empty or reversed source. ${reach ? "All that plays in the scene is taken." : ""}`.trimEnd());
  const apart: boolean = reach !== null && (a >= reach.end || b <= reach.start);
  const taken: string = apart
    ? "All that plays in the scene is taken."
    : "Their common part is taken.";
  if (ordered && reach && (a < reach.start ||
    b > reach.end)) fault(["source"], staging.selection.id,
    `The shot runs from ${a} s to ${b} s, and the staging from ${reach.start} s to ${reach.end} s. ${taken}`);
  let clamped: boolean = false;
  if (reach && (!ordered || apart || a < reach.start)) {
    start = exactSeconds(reach.start);
    clamped = true;
  }
  if (reach && (!ordered || apart || b > reach.end)) {
    end = exactSeconds(reach.end);
    clamped = true;
  } else if (!ordered) return conclude<IBinding | null>(null, found);
  if (clamped) {
    a = displayTime(start);
    b = displayTime(end);
  }
  const bodies: Map<string, IAutoMovieStagedBody> = new Map();
  if (framed.size) for (const body of compiled.motion.bodies) {
    if (framed.has(body.id) && !bodies.has(body.id)) bodies.set(body.id, body);
    if (bodies.size === framed.size) break;
  }
  for (const subject of framed) {
    const body: IAutoMovieStagedBody | undefined = bodies.get(subject);
    // The preparation of the scene tells every name that does not exist.
    if (!body) continue;
    const gaps: ReturnType<typeof absentSpans> = absentSpans(body.exists, {
      start: a,
      end: b,
    });
    if (gaps.length) fault(["source"], subject, `The framed body does not exist from ${
      gaps.map(({ start: from, end: to }): string => `${from} s to ${to} s`).join(" and from ")}.`);
  }
  let { solve, clearance } = shot;
  if (solve.type === "hold" && (solve.seconds < a || solve.seconds > b)) {
    const seconds: number = Math.min(b, Math.max(a, solve.seconds));
    fault(
      ["solve", "seconds"],
      solve.seconds,
      `The held solve is outside the shot. The camera is held as at ${seconds} s.`,
    );
    solve = { ...solve, seconds };
  }
  if (clearance.radius <= 0) {
    fault(
      ["clearance", "radius"],
      clearance.radius,
      "Invalid camera radius. The camera keeps no distance.",
    );
    clearance = { type: "refuse", radius: 0 };
  }

  const duration: number = displayTime(subtractTime(end, start));
  const events: ISourceEvent[] = [];
  const ids: Set<string> = new Set();
  for (const [i, event] of (shot.events ?? []).entries()) {
    if (
      !event.subjects.length ||
      new Set(event.subjects).size !== event.subjects.length
    )
      fault(["events", i, "subjects"], event.subjects, "An event requires unique subjects.");
    if (ids.has(event.id)) {
      fault(
        ["events", i, "id"],
        event.id,
        "Duplicate shot event. The first event of this id counts.",
      );
      continue;
    }
    ids.add(event.id);
    const at: IRatio | null = resolve(
      event.at,
      ["events", i, "at"],
      "The event is left out.",
    );
    if (!at) continue;
    if (orderTime(at, start) < 0n || orderTime(end, at) <= 0n) {
      fault(
        ["events", i, "at"],
        event.at,
        "Event outside the half-open source. The event is left out.",
      );
      continue;
    }
    const second: IRatio = subtractTime(at, start);
    if (event.window) {
      const eventSecond: number = displayTime(second);
      if (event.window.from < 0 || event.window.from > eventSecond ||
        eventSecond > event.window.to || event.window.to > duration)
        fault(["events", i, "window"], event.window, "The event falls outside its required window.");
    }
    events.push({ id: event.id, second });
  }
  const markerIds: Set<string> = new Set();
  const markers: NonNullable<typeof shot.editorialMarkers> = (shot.editorialMarkers ?? []).filter((
    marker,
    i,
  ): boolean => {
    const valid: boolean = !markerIds.has(marker.id) && !!marker.label.trim() &&
      marker.startSeconds >= 0 && marker.startSeconds < duration &&
      marker.endSeconds >= marker.startSeconds && marker.endSeconds <= duration;
    if (!valid) fault(["editorialMarkers", i], marker.id,
      "A marker must be unique, labelled and inside the shot. This one is left out.");
    markerIds.add(marker.id);
    return valid;
  });
  return conclude<IBinding | null>(
    {
      selection: projected.selection,
      scene: projected.scene,
      sceneName: projected.sceneName,
      models: projected.models,
      environment: projected.environment,
      ...(projected.chain && { chain: projected.chain }),
      // Spreading the projection would expand every linked prefix here.
      get before() { return projected.before; },
      ...(projected.backdropLimits && { backdropLimits: projected.backdropLimits }),
      ...(projected.backdropPatterns && { backdropPatterns: projected.backdropPatterns }),
      ...(projected.sceneSky && { sceneSky: projected.sceneSky }),
      ...(projected.sceneMedia && { sceneMedia: projected.sceneMedia }),
      ...(projected.scenePopulations && { scenePopulations: projected.scenePopulations }),
      staging: { ...staging, asked, compiled },
      shot: { ...shot, subjects, solve, clearance, editorialMarkers: markers },
      range: { start, end, events, markers },
    },
    found,
  );
}
