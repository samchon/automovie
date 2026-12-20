import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieMotionHumanVerdicts as Human,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { auditTimes } from "./auditTimes";
import { placeFinding } from "./placeFinding";
import { worldJoints } from "./worldJoints";

export const continuity: Motion["continuity"] = (reader, subject, interval, rate) => {
  const times = auditTimes(reader, rate, interval);
  if (!times) return motionFailure("motion.continuity", "range", subject, "a covered positive-rate grid",
    "The requested interval or sampling rate is invalid.");
  const findings = new Map<string, Human.IFinding>();
  function sample(filmSecond: number) {
    const row = reader.read({ filmSecond });
    if (!row.success) return null;
    const performer = row.value.performers.find((p) => p.id === subject);
    return performer ? worldJoints(performer) : null;
  }
  function record(check: string, bone: string, time: number, value: number, limit: number): void {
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
      const turn = Q.angle(first.rotation, last.rotation) / Q.DEG2RAD;
      if (!(distance <= Number.MAX_VALUE && turn <= Number.MAX_VALUE)) return false;
      if (distance <= Film.FILM_JUMP && turn <= Film.FILM_SITE_ATTITUDE) continue;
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
  let previous: Map<string, Frame> | null = null;
  for (const [i, time] of times.entries()) {
    const next = sample(time);
    // The motion audit measures unresolved steps after five quarterings
    // (ten halvings) of a frame. It makes no continuous clearance claim.
    if (!next?.size || (previous && !inspect(times[i - 1]!, previous, time, next, 10)))
      return motionFailure("motion.continuity", "reference", subject, "the same retained joints at each instant",
        "An observation is missing or its joint set changed at " + time + ".");
    previous = next;
  }
  return { success: true, value: [...findings.values()] };
};
