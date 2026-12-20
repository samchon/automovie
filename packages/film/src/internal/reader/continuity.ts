import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMoviePerformanceReader, IAutoMovieSequenceShot } from "@automovie/interface";

import type { IShotReader } from "./IShotReader";

export function continuity(
  previous: IShotReader,
  current: IShotReader,
  before: number,
  after: number,
  requirement: IAutoMovieSequenceShot.IContinuity,
): boolean {
  if (previous.binding.scene.id !== current.binding.scene.id ||
    previous.binding.scene.scope?.length !== current.binding.scene.scope?.length) return false;
  for (const [i, owner] of (previous.binding.scene.scope ?? []).entries()) {
    const next: typeof owner | undefined = current.binding.scene.scope?.[i];
    if (owner.type !== next?.type || owner.id !== next.id) return false;
  }
  function select(reader: IShotReader, filmSecond: number, left: boolean): IAutoMoviePerformanceReader.ISubject | null {
    const sample: ReturnType<typeof reader.reader.read> = reader.reader.read(
      left ? { filmSecond, side: "left" } : { filmSecond });
    if (!sample.success) return null;
    const subjects: IAutoMoviePerformanceReader.ISubject[] = sample.value.performers.filter(
      (subject: IAutoMoviePerformanceReader.ISubject): boolean => subject.id === requirement.node ||
        subject.placement?.path[0] === requirement.node);
    return subjects.length === 1 ? subjects[0]! : null;
  }
  const a: IAutoMoviePerformanceReader.ISubject | null = select(previous, before, true);
  const b: IAutoMoviePerformanceReader.ISubject | null = select(current, after, false);
  if (!a || !b || a.id !== b.id || !Number.isFinite(requirement.tolerance)) return false;
  if (requirement.component === "rotation")
    return AutoMovieGeometryQuaternion.angleAfterNormalize(a.root.rotation, b.root.rotation) <= requirement.tolerance;
  if (requirement.component === "translation")
    return AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(a.root.position, b.root.position)) <= requirement.tolerance;
  return false;
}
