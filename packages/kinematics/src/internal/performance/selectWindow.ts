import {
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { preparePerformanceReader } from "./preparePerformanceReader";
import { rigsOf, rigSite } from "./retainedRigs";
import { retainedMotion } from "./retainedMotion";

function sameFrame(
  a: Pick<Reader.ISubject["frames"][number], "type" | "path">,
  b: Pick<Reader.IFrameRequest, "type" | "path">,
): boolean {
  return a.type === b.type && a.path.length === b.path.length && a.path.every((step: string, i: number) => step === b.path[i]);
}

/** Restrict retained playback without consulting a newer declaration. */
export function selectWindow(
  reader: Reader,
  demand: Reader.IRequest,
  projectBones: boolean = false,
  projectShapes: boolean = false,
): IAutoMovieResult<Reader, IAutoMovieCompilerFinding, null> {
  const interval: Reader["interval"] = demand.interval ?? reader.interval;
  if (!(interval.start >= reader.interval.start && interval.end <= reader.interval.end && interval.start <= interval.end))
    return motionFailure("motion.window", "range", null, "a covered interval", "The reader does not cover this interval.");
  const ids: readonly string[] | undefined = demand.performers;
  const rigs = rigsOf(reader);
  for (const { subject, names } of demand.measures ?? []) {
    const measures = rigs?.get(subject)?.measures;
    if ((ids && !ids.includes(subject)) || names.some((name) => !measures?.has(name)))
      return motionFailure("motion.window", "reference", subject, "retained body dimensions",
        "The requested dimensions are unavailable on this reader.");
  }
  const requestedFrames = demand.frames?.length ? demand.frames : undefined;
  const framesByPerformer = requestedFrames ? new Map<string, Reader.IFrameRequest[]>() : undefined;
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
  if (!ids && !demand.interval && !projectBones && !projectShapes && !requestedFrames)
    return { success: true, value: reader };
  const selected = new Set(ids);
  const limited: Reader = preparePerformanceReader({
    ...reader,
    actions: reader.actions.filter((row) => (!ids || ids.includes(row.performer)) &&
      row.interval.end >= interval.start && row.interval.start <= interval.end),
    footfalls: reader.footfalls.filter((event) => !ids || selected.has(event.performer)),
    events: reader.events.filter((event) => !ids || ids.includes(event.performer)),
  }, interval, (instant) => {
    const result: ReturnType<Reader["read"]> = reader.read(instant);
    if (!result.success || (!ids && !projectBones && !projectShapes && !requestedFrames)) return result;
    const actors = new Map<string, Reader.ISubject>();
    for (const row of result.value.performers) actors.set(row.id, row);
    const missing = ids?.find((id) => !actors.has(id));
    if (missing !== undefined) return motionFailure("motion.window", "reference", missing,
      "an active performer", "The requested performer is absent at this instant.");
    const performers: Reader.ISubject[] = [];
    for (const id of ids ?? [...actors.keys()]) {
      const actor = actors.get(id)!;
      const keep = !projectBones || demand.keypoints?.includes(id);
      let frames = actor.frames;
      const asked = framesByPerformer?.get(id);
      if (asked?.length) {
        const rig = rigs?.get(id);
        const actorBones = actor.bones
          ?? (rig?.resolve && rig.skeleton
            ? rig.resolve(actor.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] })
            : null);
        const world = Rigid.prepareCompose(actor.root);
        const projected: Reader.ISubject["frames"][number][] = [];
        for (const frame of asked) {
          const existing = actor.frames.find((row) => sameFrame(row, frame));
          if (existing) {
            projected.push(existing);
            continue;
          }
          const name = frame.path.length === 1 ? frame.path[0]! : undefined;
          const local = name !== undefined && rig && actorBones && (frame.type === "joint" || frame.type === "site")
            ? rigSite(rig, actorBones, name)
            : undefined;
          if (!local)
            return motionFailure("motion.frame", "reference", frame.path.at(-1) ?? id,
              "a unique requested frame", "No frame belongs to that subject and path.");
          const posed = world(local);
          projected.push({
            ...frame,
            world: Transform.of(posed.position, posed.rotation),
          });
        }
        frames = projected;
      }
      performers.push(structuredClone(
        keep && frames === actor.frames ? actor : { ...actor, bones: keep ? actor.bones : null, frames },
      ));
    }
    return { success: true, value: {
      ...result.value,
      performers,
      shapes: projectShapes ? result.value.shapes.filter((row) => demand.shapes?.includes(row.entryId))
        : ids ? result.value.shapes.filter((row) => selected.has(row.entryId)) : result.value.shapes,
    } };
  }, reader, undefined, undefined, undefined, ids ? selected : undefined);
  if (retainedMotion in reader) Object.defineProperty(limited, retainedMotion, { value: reader[retainedMotion] });
  return { success: true, value: limited };
}
