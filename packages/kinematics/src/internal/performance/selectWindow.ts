import {
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { cloneSubjectSample } from "./cloneSubjectSample";
import { preparePerformanceReader } from "./preparePerformanceReader";
import { retainedMotion } from "./retainedMotion";
import { rigSite, rigsOf } from "./retainedRigs";

/** Restrict retained playback without consulting a newer declaration. */
export function selectWindow(
  reader: Reader,
  demand: Reader.IRequest,
  projectBones: boolean = false,
  projectShapes: boolean = false,
): IAutoMovieResult<Reader, IAutoMovieCompilerFinding, null> {
  const interval: Reader["interval"] = demand.interval ?? reader.interval;
  if (
    !(interval.start >= reader.interval.start &&
    interval.end <= reader.interval.end &&
    interval.start <= interval.end)
  )
    return motionFailure("motion.window", "range", null, "a covered interval", "The reader does not cover this interval.");
  const ids: readonly string[] | undefined = demand.performers;
  const rigs = rigsOf(reader);
  for (const { subject, names } of demand.measures ?? []) {
    const measures = rigs?.get(subject)?.measures;
    if (
      (ids &&
      !ids.includes(subject)) ||
      names.some((name) => !measures?.has(name))
    )
      return motionFailure("motion.window", "reference", subject, "retained body dimensions",
        "The requested dimensions are unavailable on this reader.");
  }
  const requestedFrames = demand.frames?.length ? demand.frames : undefined;
  const framesByPerformer = requestedFrames
    ? new Map<string, Reader.IFrameRequest[]>()
    : undefined;
  if (requestedFrames && framesByPerformer) {
    for (const frame of requestedFrames) {
      if (ids && !ids.includes(frame.performer))
        return motionFailure("motion.frame", "reference", frame.performer, "a selected performer",
          "The requested frame belongs to an excluded performer.");
      const list = framesByPerformer.get(frame.performer) ?? [];
      list.push(frame);
      framesByPerformer.set(frame.performer, list);
    }
  }
  if (
    !ids &&
    !demand.interval &&
    !projectBones &&
    !projectShapes &&
    !requestedFrames
  )
    return { success: true, value: reader };
  const selected = new Set(ids);
  const keypointsSet = projectBones && demand.keypoints?.length
    ? new Set(demand.keypoints)
    : undefined;
  const shapesSet = projectShapes && demand.shapes?.length
    ? new Set(demand.shapes)
    : undefined;
  const limited: Reader = preparePerformanceReader({
    ...reader,
    actions: reader.actions.filter((row) => (!ids || selected.has(row.performer)) &&
      row.interval.end >= interval.start && row.interval.start <= interval.end),
    footfalls: reader.footfalls.filter((event) => !ids || selected.has(event.performer)),
    events: reader.events.filter((event) => !ids || selected.has(event.performer)),
  }, interval, (instant) => {
    const result: ReturnType<Reader["read"]> = reader.read(instant);
    if (
      !result.success || (!ids && !projectBones && !projectShapes && !requestedFrames)
    )
      return result;
    const rawPerformers = result.value.performers;
    let actors: Map<string, Reader.ISubject> | undefined;
    if (ids && rawPerformers.length > 1) {
      actors = new Map<string, Reader.ISubject>();
      for (let i = 0; i < rawPerformers.length; ++i)
        actors.set(rawPerformers[i]!.id, rawPerformers[i]!);
    }
    const count = ids ? ids.length : rawPerformers.length;
    const performers: Reader.ISubject[] = new Array(count);
    for (let idx = 0; idx < count; ++idx) {
      const id = ids ? ids[idx]! : rawPerformers[idx]!.id;
      const actor = ids
        ? (actors ? actors.get(id) : rawPerformers[0]?.id === id ? rawPerformers[0] : undefined)
        : rawPerformers[idx]!;
      if (!actor) return motionFailure("motion.window", "reference", id,
        "an active performer", "The requested performer is absent at this instant.");
      const keep = !projectBones || (keypointsSet?.has(id) ?? false);
      let frames = actor.frames;
      const asked = framesByPerformer?.get(id);
      if (asked?.length) {
        const rig = rigs?.get(id);
        const actorBones = actor.bones
          ?? (rig?.resolve && rig.skeleton
            ? rig.resolve(actor.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] })
            : null);
        const world = Rigid.prepareCompose(actor.root);
        const projected: Reader.ISubject["frames"][number][] = new Array(asked.length);
        for (let f = 0; f < asked.length; ++f) {
          const frame = asked[f]!;
          let existing: Reader.ISubject["frames"][number] | undefined;
          for (let e = 0; e < actor.frames.length; ++e) {
            if (sameFrame(actor.frames[e]!, frame)) {
              existing = actor.frames[e]!;
              break;
            }
          }
          if (existing) {
            projected[f] = existing;
            continue;
          }
          const name = frame.path.length === 1 ? frame.path[0]! : undefined;
          const local = name !== undefined && rig && actorBones && (frame.type === "joint" || frame.type === "site")
            ? rigSite(rig, actorBones, name, actor.motion?.pose.compression)
            : undefined;
          if (!local)
            return motionFailure("motion.frame", "reference", frame.path.at(-1) ?? id,
              "a unique requested frame", "No frame belongs to that subject and path.");
          const posed = world(local);
          projected[f] = {
            ...frame,
            world: Transform.of(posed.position, posed.rotation),
          };
        }
        frames = projected;
      }
      performers[idx] = cloneSubjectSample(
        actor,
        keep && frames === actor.frames ? undefined : { bones: keep ? actor.bones : null, frames },
      );
    }
    let shapes: readonly Reader.ISample["shapes"][number][] = result.value.shapes;
    if (projectShapes) {
      if (!shapesSet) shapes = [];
      else {
        const filtered: Reader.ISample["shapes"][number][] = [];
        for (let i = 0; i < shapes.length; ++i) {
          if (shapesSet.has(shapes[i]!.entryId)) filtered.push(shapes[i]!);
        }
        shapes = filtered;
      }
    } else if (ids) {
      const filtered: Reader.ISample["shapes"][number][] = [];
      for (let i = 0; i < shapes.length; ++i) {
        if (selected.has(shapes[i]!.entryId)) filtered.push(shapes[i]!);
      }
      shapes = filtered;
    }
    return { success: true, value: {
      ...result.value,
      performers,
      shapes,
    } };
  }, reader, undefined, undefined, undefined, ids ? selected : undefined);
  if (retainedMotion in reader)
    Object.defineProperty(limited, retainedMotion, { value: reader[retainedMotion] });
  return { success: true, value: limited };
}

function sameFrame(
  a: Pick<Reader.ISubject["frames"][number], "type" | "path">,
  b: Pick<Reader.IFrameRequest, "type" | "path">,
): boolean {
  if (a.type !== b.type || a.path.length !== b.path.length) return false;
  for (let i = 0; i < a.path.length; ++i)
    if (a.path[i] !== b.path[i]) return false;
  return true;
}
