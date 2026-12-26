import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureSource } from "./IMeasureSource";
import type { IMovedBody } from "./IMovedBody";
import type { IMovingFrame } from "./IMovingFrame";
import type { IRelationForce } from "./IRelationForce";
import type { IWeighedBody } from "./IWeighedBody";
import type { IWrench } from "./IWrench";
import { actingInfluence } from "./actingInfluence";
import { cutBodies } from "./cutBodies";
import { instantRange } from "./instantRange";
import { missingBody } from "./missingBody";
import { moveBodies } from "./moveBodies";
import { nameStatement } from "./nameStatement";
import { prepareBearingMeasure } from "./prepareBearingMeasure";
import { readRelationForces } from "./readRelationForces";
import { sampleSeen } from "./sampleSeen";
import { weighBody } from "./weighBody";

/**
 * The power of all joints of a body together: the rate of its energy less the work of its
 * contacts.
 *
 * A contact that stands still does no work, so its force is not asked. It counts as standing
 * while its place and its attitude would change by less than the tolerance over the whole
 * relation. One that moves does the work of the force that its contact has to give, at the place
 * where that acts, so a surface that rolls does none.
 *
 * Nothing bounds a power between two readings, so the answer over a time is one by samples.
 */
export function sourcePower(
  context: IMeasureContext,
  body: number,
  interval: IAutoMovieMotionInterval,
): IMeasureSource {
  const { motion, staging } = context;
  const resolved: IAutoMovieResolvedBody = staging.bodies[body]!;
  const { gravity, tolerance } = staging.staging;
  const measure = prepareBearingMeasure(context);
  const open = (missing: string): IMeasureOpen => ({
    type: "open",
    missing,
    halve: false,
  });
  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IMeasureRange | IMeasureOpen => {
    const absent: IMeasureOpen | null = missingBody(
      motion.bodies[body]!,
      second,
      side,
    );
    if (absent) return absent;
    const links: (body: number) => IMovedBody = moveBodies(
      motion,
      second,
      side,
    );
    const own: IWeighedBody | string = weighBody(
      body,
      resolved,
      links(body),
      gravity,
    );
    if (typeof own === "string") return open(own);
    const forces: readonly IRelationForce[] | string = readRelationForces(
      context,
      links,
      second,
      side,
      body,
      measure,
    );
    if (typeof forces === "string") return open(forces);
    const influence: string | null = actingInfluence(context, [body], {
      start: second,
      end: second,
    });
    if (influence !== null) return open(influence);

    let power: number = own.wrenches.reduce(
      (sum, wrench, link) => sum + workOf(wrench, own.moved.links[link]!, own.centre),
      0,
    );
    for (const { a, b, pass, place, relation } of forces) {
      const { start, end } = relation.interval;
      for (const [frame, factor] of [
        [a, -1],
        [b, 1],
      ] as const) {
        if (frame.body !== body) continue;
        const link: IMovingFrame = own.moved.links[frame.link]!;
        const way: number = AutoMovieGeometryVector3.length(speedAt(link, place)) *
          (end - start);
        const turn: number = AutoMovieGeometryVector3.length(link.turning) *
          (end - start);
        if (
          way <= tolerance.distance &&
          turn <= tolerance.angle * AutoMovieGeometryQuaternion.DEG2RAD
        )
          continue;
        const passed = pass();
        if (!passed)
          return open(`force of relation ${nameStatement(relation.statement)}`);
        power -= factor * workOf(passed, link, passed.point);
      }
    }
    return instantRange(power);
  };
  return {
    unit: "W",
    cuts: cutBodies(motion, [body], interval),
    ...sampleSeen(read),
  };
}

/** Velocity of the point of a link that is at a place, metres per second. */
function speedAt(
  { position, turning, velocity }: IMovingFrame,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  const { add, cross, subtract } = AutoMovieGeometryVector3;
  return add(velocity, cross(turning, subtract(point, position)));
}

/** The work per second of a wrench about a point on a link, watts. */
function workOf(
  { force, moment }: IWrench,
  link: IMovingFrame,
  about: IAutoMovieVector3,
): number {
  const { dot } = AutoMovieGeometryVector3;
  return dot(force, speedAt(link, about)) + dot(moment, link.turning);
}
