import type {
  AutoMovieFilmFindingKind, IAutoMovieCompilerFinding, IAutoMovieCompilerMotion,
  IAutoMovieCompilerQueryContext, IAutoMovieCompilerRequest, IAutoMovieCompilerSelection,
  IAutoMovieFilmShotKey, IAutoMovieShot,
} from "@automovie/interface";

import { filmFinding } from "../diagnostics/filmFinding";
import type { IRatio } from "../edit-clock/IRatio";
import type { ISourceEvent } from "../edit-clock/ISourceEvent";
import { displayTime } from "../edit-clock/displayTime";
import { subtractTime } from "../edit-clock/subtractTime";
import type { IBinding } from "./IBinding";
import type { IFilmResult } from "./IFilmResult";
import { projectShot } from "./projectShot";
import { resolveBound } from "./resolveBound";

export function bindShot(
  request: IAutoMovieCompilerRequest,
  input: string | IAutoMovieFilmShotKey | IAutoMovieShot | IAutoMovieCompilerSelection<"shot">,
): IFilmResult<IBinding> {
  const selection: IAutoMovieCompilerSelection<"shot"> = typeof input === "string" ?
    { target: "shot", id: input } : "target" in input ? input :
      input.type === "shot" ? { target: "shot", id: input.id } :
        { target: "shot", id: input.shotId, scope: input.scope ?? [] };
  const projected: IFilmResult<Omit<IBinding, "range">> = request.run<Omit<IBinding, "range">, AutoMovieFilmFindingKind>(
    { selection }, (context: IAutoMovieCompilerQueryContext) => {
      const value: ReturnType<typeof projectShot> = projectShot(context, selection);
      return "domain" in value ? { success: false, value: null, errors: [value] } : { success: true, value };
    });
  if (!projected.success) return projected;
  const { performance, shot } = projected.value;
  const errors: IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[] = [];
  function fault(path: (string | number)[], value: unknown, reason: string): void {
    errors.push(filmFinding("film.bind", "edit", path, value, "A unique address inside the performance",
      reason, "Use available performers and increasing source bounds, with distinct region and event ids."));
  }
  function resolve(bound: Parameters<typeof resolveBound>[2], path: (string | number)[]): IRatio | null {
    const before: number = errors.length;
    const time: IRatio | null = resolveBound(request.motion.query, performance, bound, (findings): void => {
      for (const failure of findings) {
        const finding = filmFinding("film.bind", "edit", path, bound, failure.expected, failure.reason, failure.fix);
        errors.push(failure.domain === "compiler" ? {
          ...finding, causes: [failure], sources: failure.sources, iterations: failure.iterations,
          ...(failure.feasible ? { feasible: failure.feasible } : {}),
        } : { ...finding, sources: failure.sources, iterations: failure.iterations });
      }
    });
    if (!time && errors.length === before) fault(path, bound, "Invalid or unrepresentable film instant.");
    return time;
  }
  const start: IRatio | null = resolve(shot.source.start, ["source", "start"]);
  const end: IRatio | null = resolve(shot.source.end, ["source", "end"]);
  const subjects: Set<string | undefined> = new Set();
  const regions: Set<string> = new Set();
  for (const [i, region] of shot.subjects.entries()) {
    if (regions.has(region.id)) fault(["subjects", i, "id"], region.id, "Duplicate region.");
    regions.add(region.id);
    if (!projected.value.performers.includes(region.performer))
      fault(["subjects", i, "performer"], region.performer, "Unknown performer.");
    if (!region.joints?.length && !region.frames?.length)
      fault(["subjects", i], region.id, "The region has no observation points.");
    if (region.joints && new Set(region.joints).size !== region.joints.length)
      fault(["subjects", i, "joints"], region.joints, "Duplicate joint.");
    for (const field of ["hard", "dead"] as const) {
      const zone = region[field];
      if (zone && (zone.left < 0 || zone.left > zone.right || zone.right > 1 ||
        zone.top < 0 || zone.top > zone.bottom || zone.bottom > 1))
        fault(["subjects", i, field], zone, "Invalid closed screen rectangle.");
    }
    subjects.add(region.performer);
  }
  if (!subjects.size) subjects.add(undefined);
  if (start && end) {
    const a: number = displayTime(start);
    const b: number = displayTime(end);
    // Reject reversed bounds or duration subtraction overflow.
    if (a < b && b - a < Infinity) {
      // Valid positive shot interval.
    } else fault(["source"], shot.source, "Empty or reversed source.");
    for (const performer of subjects) {
      const extent: ReturnType<IAutoMovieCompilerMotion["query"]["extent"]> = request.motion.query.extent(performance, performer);
      if (!extent.success || a < extent.value.start || b > extent.value.end)
        fault(["source"], performer ?? performance.id, "The requested source exceeds the available interval.");
    }
    if (shot.solve.type === "hold" && (shot.solve.seconds < a || shot.solve.seconds > b))
      fault(["solve", "seconds"], shot.solve.seconds, "The held solve is outside the shot.");
  }
  const events: ISourceEvent[] = [];
  const ids: Set<string> = new Set();
  for (const [i, event] of (shot.events ?? []).entries()) {
    if (ids.has(event.id)) fault(["events", i, "id"], event.id, "Duplicate shot event.");
    if (!event.subjects.length || new Set(event.subjects).size !== event.subjects.length)
      fault(["events", i, "subjects"], event.subjects, "An event requires unique subjects.");
    ids.add(event.id);
    const at: IRatio | null = resolve(event.at, ["events", i, "at"]);
    if (!at || !start || !end) continue;
    if (subtractTime(at, start).n < 0n || subtractTime(end, at).n <= 0n) {
      fault(["events", i, "at"], event.at, "Event outside the half-open source.");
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
  if (!start || !end) return { success: false, value: null, errors };
  const markers: NonNullable<typeof shot.editorialMarkers> = shot.editorialMarkers ?? [];
  const markerIds: Set<string> = new Set();
  const duration: number = displayTime(subtractTime(end, start));
  for (const [i, marker] of markers.entries()) {
    if (markerIds.has(marker.id) || !marker.label.trim() ||
      marker.startSeconds < 0 || marker.startSeconds >= duration ||
      marker.endSeconds < marker.startSeconds || marker.endSeconds > duration)
      fault(["editorialMarkers", i], marker.id, "A marker must be unique, labelled and inside the shot.");
    markerIds.add(marker.id);
  }
  if (errors.length) return { success: false, value: null, errors };
  return { success: true, value: { ...projected.value, range: { start, end, events, markers } } };
}
