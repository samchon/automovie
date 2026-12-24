import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieMotionHumanVerdicts as Human,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { placeFinding } from "./placeFinding";
import { worldJoints } from "./worldJoints";

export function prepareContinuity(
  reader: Reader, subject: string, turns: boolean,
  displayed?: (subject: string, time: number) => Map<string, Frame> | null,
) {
  const findings = new Map<string, Human.IFinding>();
  let failure: Extract<ReturnType<Reader["read"]>, { success: false }> | undefined;
  function sample(filmSecond: number) {
    if (displayed) return displayed(subject, filmSecond);
    const row = reader.read({ filmSecond });
    if (!row.success) {
      failure ??= row;
      return null;
    }
    const performers = row.value.performers;
    for (let i = 0; i < performers.length; ++i) {
      if (performers[i]!.id === subject) return worldJoints(performers[i]!);
    }
    return null;
  }
  function record(
    check: string,
    bone: string,
    time: number,
    value: number,
    limit: number,
  ): void {
    const key = check + "/" + bone;
    if (value > limit && value > (findings.get(key)?.value ?? 0))
      findings.set(key, placeFinding(reader, subject, time, check, bone, value, limit));
  }
  function inspect(
    start: number, a: Map<string, Frame>, end: number, b: Map<string, Frame>, remaining: number,
  ): boolean {
    if (!a.size || a.size !== b.size) return false;
    for (const [bone, first] of a) {
      const last = b.get(bone);
      if (!last) return false;
      const distance = V.distance(first.position, last.position);
      const turn = turns
        ? Q.angle(first.rotation, last.rotation) / Q.DEG2RAD
        : 0;
      if (Math3.overflowsBinary64(distance) || Math3.overflowsBinary64(turn))
        return false;
      if (distance <= Film.FILM_JUMP && turn <= Film.FILM_SITE_ATTITUDE)
        continue;
      const mid = start + (end - start) / 2;
      if (remaining && start < mid && mid < end) {
        const middle = sample(mid);
        return !!middle && inspect(start, a, mid, middle, remaining - 1) &&
          inspect(mid, middle, end, b, remaining - 1);
      }
      record("jump", bone, end, distance, Film.FILM_JUMP);
      record("turn", bone, end, turn, Film.FILM_SITE_ATTITUDE);
    }
    return true;
  }
  let previous: Map<string, Frame> | undefined;
  let from = 0;
  function observe(time: number, joints: Map<string, Frame>): boolean {
    // Five quarterings of a film interval, as defined by the motion audit.
    // Only intervals exceeding the displayed step or turn need refinement.
    if (
      !joints.size ||
      (previous &&
      !inspect(from, previous, time, joints, 10))
    )
      return false;
    previous = joints;
    from = time;
    return true;
  }
  return {
    observe, findings, sample,
    /** The first refused pose between two observations. */
    get failure() { return failure; },
  };
}
