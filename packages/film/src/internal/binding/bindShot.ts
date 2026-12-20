import type {
  AutoMovieFilmFindingKind, IAutoMovieCompilerFinding, IAutoMovieCompilerMotion,
  IAutoMovieCompilerQueryContext, IAutoMovieCompilerRequest, IAutoMovieCompilerSelection,
  IAutoMovieFilmShotKey, IAutoMovieShot,
} from "@automovie/interface";

import { filmFinding } from "../diagnostics/filmFinding";
import { refuse } from "../diagnostics/refuse";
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
  const projected: IFilmResult<Omit<IBinding, "range"> | null> = request.run<Omit<IBinding, "range"> | null, AutoMovieFilmFindingKind>(
    { selection }, (context: IAutoMovieCompilerQueryContext) => ({
      success: true, value: projectShot(context, selection),
    }));
  if (!projected.success) return projected;
  if (!projected.value) return refuse("film.bind", "edit", ["scene"], selection.id, "A shot, scene and performance",
    "A declaration is unavailable in this scope.", "Check the shot, scene and performance references.");
  const { performance, shot } = projected.value;
  const errors: IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[] = [];
  function fault(path: (string | number)[], value: unknown, reason: string): void {
    errors.push(filmFinding("film.bind", "edit", path, value, "A unique address inside the performance",
      reason, "Use available performers and increasing source bounds, with distinct region and event ids."));
  }
  const start: IRatio | null = resolveBound(request.motion, performance, shot.source.start);
  const end: IRatio | null = resolveBound(request.motion, performance, shot.source.end);
  if (!start) fault(["source", "start"], shot.source.start, "Unknown or invalid opening bound.");
  if (!end) fault(["source", "end"], shot.source.end, "Unknown or invalid closing bound.");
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
      if (zone && !(zone.left >= 0 && zone.left <= zone.right && zone.right <= 1 &&
        zone.top >= 0 && zone.top <= zone.bottom && zone.bottom <= 1))
        fault(["subjects", i, field], zone, "Invalid closed screen rectangle.");
    }
    subjects.add(region.performer);
  }
  if (!subjects.size) subjects.add(undefined);
  if (start && end) {
    const a: number = displayTime(start);
    const b: number = displayTime(end);
    if (!(a < b && Number.isFinite(b - a))) fault(["source"], shot.source, "Empty or reversed source.");
    for (const performer of subjects) {
      const extent: ReturnType<IAutoMovieCompilerMotion["extent"]> = request.motion.extent(performance, performer);
      if (!extent.success || a < extent.value.start || b > extent.value.end)
        fault(["source"], performer ?? performance.id, "The requested source exceeds the available interval.");
    }
    if (shot.solve.type === "hold" && !(shot.solve.seconds >= a && shot.solve.seconds <= b))
      fault(["solve", "seconds"], shot.solve.seconds, "The held solve is outside the shot.");
  }
  const events: ISourceEvent[] = [];
  const ids: Set<string> = new Set();
  for (const [i, event] of (shot.events ?? []).entries()) {
    if (ids.has(event.id)) fault(["events", i, "id"], event.id, "Duplicate shot event.");
    if (!event.subjects.length || new Set(event.subjects).size !== event.subjects.length)
      fault(["events", i, "subjects"], event.subjects, "An event requires unique subjects.");
    ids.add(event.id);
    const at: IRatio | null = resolveBound(request.motion, performance, event.at);
    if (!at || !start || !end || subtractTime(at, start).n < 0n || subtractTime(end, at).n <= 0n) {
      fault(["events", i, "at"], event.at, "Event outside the half-open source.");
      continue;
    }
    const second: IRatio = subtractTime(at, start);
    if (event.window && !(event.window.from >= 0 && event.window.from <= displayTime(second) &&
      displayTime(second) <= event.window.to && event.window.to <= displayTime(subtractTime(end, start))))
      fault(["events", i, "window"], event.window, "The event falls outside its required window.");
    events.push({ id: event.id, second });
  }
  if (!start || !end || errors.length) return { success: false, value: null, errors };
  const markers: NonNullable<typeof shot.editorialMarkers> = shot.editorialMarkers ?? [];
  const markerIds: Set<string> = new Set();
  const duration: number = displayTime(subtractTime(end, start));
  for (const [i, marker] of markers.entries()) {
    if (markerIds.has(marker.id) || !marker.label.trim() ||
      !(marker.startSeconds >= 0 && marker.startSeconds < duration &&
        marker.endSeconds >= marker.startSeconds && marker.endSeconds <= duration))
      fault(["editorialMarkers", i], marker.id, "A marker must be unique, labelled and inside the shot.");
    markerIds.add(marker.id);
  }
  if (errors.length) return { success: false, value: null, errors };
  return { success: true, value: { ...projected.value, range: { start, end, events, markers } } };
}
