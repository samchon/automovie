import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerMotion,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerSelection,
  IAutoMovieFilmShotKey,
  IAutoMovieMotionInterval,
  IAutoMovieShot,
  IAutoMovieStagedBody,
  IAutoMovieStagingCompilation,
} from "@automovie/interface";

import type { IFilmFinding } from "../diagnostics/IFilmFinding";
import type { IFindings } from "../diagnostics/IFindings";
import { causedFinding } from "../diagnostics/causedFinding";
import { conclude } from "../diagnostics/conclude";
import { filmFinding } from "../diagnostics/filmFinding";
import { gather } from "../diagnostics/gather";
import { refuse } from "../diagnostics/refuse";
import type { IRatio } from "../edit-clock/IRatio";
import type { ISourceEvent } from "../edit-clock/ISourceEvent";
import { displayTime } from "../edit-clock/displayTime";
import { exactSeconds } from "../edit-clock/exactSeconds";
import { subtractTime } from "../edit-clock/subtractTime";
import { absentSpans } from "../staged/absentSpans";
import { stagedBound } from "../staged/stagedBound";
import type { IBinding } from "./IBinding";
import type { IFilmResult } from "./IFilmResult";
import { projectShot } from "./projectShot";
import { resolveBound } from "./resolveBound";

/**
 * Read a shot with its scene, and find its source on the clock of what plays there.
 *
 * What the shot states wrongly is replaced by the nearest that can be drawn, or
 * left out, and told. Null remains where nothing plays, or where no length of the
 * shot can be found.
 */
export function bindShot(
  request: IAutoMovieCompilerRequest,
  input: string | IAutoMovieFilmShotKey | IAutoMovieShot | IAutoMovieCompilerSelection<"shot">,
): IFilmResult<IBinding, IBinding | null> {
  type IProjected = Omit<IBinding, "range">;
  type IPath = readonly (string | number)[];
  const selection: IAutoMovieCompilerSelection<"shot"> = typeof input === "string"
    ? { target: "shot", id: input }
    : "target" in input
      ? input
      : input.type === "shot"
        ? { target: "shot", id: input.id }
        : { target: "shot", id: input.shotId, scope: input.scope ?? [] };
  const found: IFindings = { errors: [], warnings: [] };
  const projected: IProjected | null = gather(
    found,
    request.run<IProjected, AutoMovieFilmFindingKind, IProjected | null>(
      { selection },
      (context: IAutoMovieCompilerQueryContext) =>
        projectShot(context, selection),
    ),
  );
  if (!projected) return conclude<IBinding | null>(null, found);
  const { performance, staging, performers, shot } = projected;
  let compiled: IAutoMovieStagingCompilation | null = null;
  if (staging) {
    const result: ReturnType<typeof request.staging.compile> = request.staging.compile(
      { staging: staging.selection },
    );
    for (
      const cause of
      [...(result.success ? [] : result.errors), ...(result.warnings ?? [])]
    )
      (cause.severity === "warning" ? found.warnings : found.errors).push(
        causedFinding("film.bind", cause.kind === "stale" ? "stale" : "service", ["scene", "staging"], staging.selection.id, cause));
    if (!result.value) return conclude<IBinding | null>(null, found);
    compiled = result.value;
  }
  function fault(path: IPath, value: unknown, reason: string): void {
    found.errors.push(
      filmFinding(
        "film.bind",
        "edit",
        path,
        value,
        "A unique address inside the scene",
        reason,
        "Use available performers or bodies and increasing source bounds, with distinct region and event ids.",
      ),
    );
  }
  function forward(
    failure: IAutoMovieCompilerMotion.IFinding,
    path: IPath,
    value: unknown,
    instead: string,
  ): void {
    const told: IFilmFinding = failure.domain === "compiler" && failure.producer !== "film.bind" ?
      causedFinding("film.bind", "edit", path, value, failure) :
      { ...filmFinding("film.bind", "edit", path, value, failure.expected, failure.reason, failure.fix),
        sources: failure.sources, iterations: failure.iterations };
    found.errors.push({ ...told, reason: `${told.reason} ${instead}` });
  }
  const declared: Parameters<typeof resolveBound>[1] = (
    bound,
  ): ReturnType<Parameters<typeof resolveBound>[1]> => {
    if (compiled) return stagedBound(compiled, bound);
    if (bound.type === "moment") return refuse("film.bind", "edit", [], bound, "An instant, a cue, a second or a frame",
      "The scene names a performance, which declares no moment.", "Name an instant or a cue of the performance.");
    return request.motion.query.instant(performance!, bound);
  };
  function resolve(
    bound: Parameters<typeof resolveBound>[0],
    path: IPath,
    instead: string,
  ): IRatio | null {
    const before: number = found.errors.length;
    const time: IRatio | null = resolveBound(
      bound,
      declared,
      (findings): void => {
        for (const failure of findings) forward(failure, path, bound, instead);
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
    const known: boolean = performers.includes(region.performer);
    if (known) framed.add(region.performer);
    else fault(["subjects", i, "performer"], region.performer, "Unknown performer. The region has no points.");
    if (!region.joints?.length && !region.frames?.length)
      fault(["subjects", i], region.id, "The region has no observation points.");
    const joints: string[] = [...new Set(region.joints)];
    if (region.joints && joints.length !== region.joints.length)
      fault(["subjects", i, "joints"], region.joints, "Duplicate joint. Each joint counts once.");
    function zone(field: "hard" | "dead"): typeof region["hard"] {
      const box: typeof region["hard"] = region[field];
      if (!box || (box.left >= 0 && box.left <= box.right && box.right <= 1 &&
        box.top >= 0 && box.top <= box.bottom && box.bottom <= 1)) return box;
      fault(["subjects", i, field], box, "Invalid closed screen rectangle. The region is not held to it.");
      return null;
    }
    return { ...region, ...(known ? region.joints && { joints } : { joints: [], frames: [] }), hard: zone("hard"), dead: zone("dead") };
  });

  let reach: IAutoMovieMotionInterval | null = compiled?.motion.interval ??
    null;
  const extents: Map<string | undefined, IAutoMovieMotionInterval> = new Map();
  if (!compiled) for (const performer of framed.size ? framed : [undefined]) {
    const extent: ReturnType<IAutoMovieCompilerMotion["query"]["extent"]> = request.motion.query.extent(
      performance!,
      performer,
    );
    if (!extent.success) {
      for (const failure of extent.errors)
        forward(failure, ["source"], performer ?? performance!.id, "The shot is taken as it is declared.");
      continue;
    }
    const { start, end } = extent.value;
    extents.set(performer, { start, end });
    reach =
      reach ? { start: Math.max(reach.start, start), end: Math.min(reach.end, end) } : { start, end };
  }
  if (reach && !(reach.start < reach.end)) {
    fault(
      ["source"],
      [...extents.keys()],
      "The framed performers are never on together. The shot is taken as it is declared.",
    );
    reach = null;
  }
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
  if (ordered && compiled && reach && (a < reach.start ||
    b > reach.end)) fault(["source"], staging!.selection.id,
    `The shot runs from ${a} s to ${b} s, and the staging from ${reach.start} s to ${reach.end} s. ${taken}`);
  if (ordered) for (const [performer, extent] of extents) if (
    a < extent.start ||
    b > extent.end
  )
    fault(["source"], performer ?? performance!.id, `The requested source exceeds the available interval.${
      reach ? ` ${taken}` : ""}`);
  if (reach && (!ordered ||
    apart ||
    a < reach.start))
    start = exactSeconds(reach.start);
  if (reach && (!ordered ||
    apart ||
    b > reach.end))
    end = exactSeconds(reach.end);
  else if (!ordered) return conclude<IBinding | null>(null, found);
  a = displayTime(start);
  b = displayTime(end);
  for (const subject of compiled ? framed : []) {
    const body: IAutoMovieStagedBody = compiled!.motion.bodies.find(
      ({ id }): boolean => id === subject,
    )!;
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
  if (!(clearance.radius > 0)) {
    fault(
      ["clearance", "radius"],
      clearance.radius,
      "Invalid camera radius. The camera keeps no distance.",
    );
    clearance = { type: "refuse", radius: 0 };
  }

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
    if (subtractTime(at, start).n < 0n || subtractTime(end, at).n <= 0n) {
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
      const shotDuration: number = displayTime(subtractTime(end, start));
      if (event.window.from < 0 || event.window.from > eventSecond ||
        eventSecond > event.window.to || event.window.to > shotDuration)
        fault(["events", i, "window"], event.window, "The event falls outside its required window.");
    }
    events.push({ id: event.id, second });
  }
  const markerIds: Set<string> = new Set();
  const duration: number = displayTime(subtractTime(end, start));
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
      ...projected,
      shot: { ...shot, subjects, solve, clearance, editorialMarkers: markers },
      range: { start, end, events, markers },
    },
    found,
  );
}
