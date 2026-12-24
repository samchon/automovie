import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { incomingVelocity } from "../projectile-flight/incomingVelocity";
import { prepareArc } from "../projectile-flight/prepareArc";

/** Differentiate the displayed centre under one continuous grip, independently of the launch law. */
export function incomingRelease(
  reader: Reader,
  prop: string,
  centre: Vector,
  end: number,
  { step, until, target }: Motion.IIncoming,
): Motion.IIncomingResult | null {
  const mid = end - step, start = end - 2 * step;
  if (!(reader.interval.start <= start && start < mid && mid < end && end <= until &&
      until <= reader.interval.end && Number.isFinite(until))) return null;
  const rows = reader.custody.filter(
    (row) => row.prop === prop && row.interval.start < end && row.interval.end > start,
  );
  if (
    rows.length !== 1 ||
    rows[0]!.interval.start > start ||
    rows[0]!.interval.end !== end
  )
    return null;
  function sample(filmSecond: number): Vector | null {
    const result = reader.prop(prop, {
      filmSecond,
      side: filmSecond === end ? "left" : "right",
    });
    return result.success ? Rigid.preparePoint(result.value)(centre) : null;
  }
  const a = sample(start), b = sample(mid), c = sample(end);
  if (!a || !b || !c) return null;
  const velocity = incomingVelocity(start, mid, end, a, b, c);
  const speed = Math.hypot(velocity.x, velocity.y, velocity.z);
  const arc = prepareArc({
    origin: c,
    velocity,
    gravity: Gravity.down(),
    scope: { start: end, end: until },
  });
  if (!arc || !Number.isFinite(speed)) return null;
  const { position } = arc.at(until);
  const miss = Math.hypot(
    position.x - target.x,
    position.y - target.y,
    position.z - target.z,
  );
  return Number.isFinite(miss) ? { velocity, speed, position, miss } : null;
}
