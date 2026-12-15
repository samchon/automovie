import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
  type AutoMovieCorePhysics,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanAuditPreparedShapes } from "./IHumanAuditPreparedShapes";
import type { IHumanAuditProbeBall } from "./IHumanAuditProbeBall";
import { prepareMotionHumanAuditShapes } from "./prepareMotionHumanAuditShapes";

/**
 * Read probes in the target segment's frame.
 *
 * With an output array, fill every probe depth and optional room and return
 * zero. Without one, return the greatest depth in metres. Each probe then
 * starts at the previous maximum, so a hull plane below it rules out that
 * hull without reading its remaining planes.
 */
export function prepareMotionHumanAuditProbes(
  shapes: readonly IAutoMoviePhysicalShape[],
): (placed: IAutoMovieMotionHumanColliders.IPlaced) => (
  probes: readonly IAutoMovieVector3[],
  a: IAutoMovieMotionHumanColliders.IPlaced,
  out?: Float64Array,
  room?: Float64Array,
) => number {
  const {
    balls,
    localHulls,
    bounds,
    distances,
  }: IHumanAuditPreparedShapes = prepareMotionHumanAuditShapes(shapes);
  const shapeCount: number = shapes.length;
  return ({ pose }: IAutoMovieMotionHumanColliders.IPlaced) => {
    const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
      pose.rotation,
    );
    return (
      probes: readonly IAutoMovieVector3[],
      a: IAutoMovieMotionHumanColliders.IPlaced,
      out?: Float64Array,
      room?: Float64Array,
    ): number => {
      const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
        inverse,
        a.pose.rotation,
      );
      const position: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
        inverse,
        AutoMovieCoreVector3.subtract(a.pose.position, pose.position),
      );
      let peak: number = 0;
      const rx: number = rotation.x;
      const ry: number = rotation.y;
      const rz: number = rotation.z;
      const rw: number = rotation.w;
      const xx: number = rx * rx;
      const yy: number = ry * ry;
      const zz: number = rz * rz;
      const xy: number = rx * ry;
      const xz: number = rx * rz;
      const yz: number = ry * rz;
      const wxr: number = rw * rx;
      const wyr: number = rw * ry;
      const wzr: number = rw * rz;
      const m00: number = 1 - 2 * (yy + zz);
      const m01: number = 2 * (xy - wzr);
      const m02: number = 2 * (xz + wyr);
      const m10: number = 2 * (xy + wzr);
      const m11: number = 1 - 2 * (xx + zz);
      const m12: number = 2 * (yz - wxr);
      const m20: number = 2 * (xz - wyr);
      const m21: number = 2 * (yz + wxr);
      const m22: number = 1 - 2 * (xx + yy);
      const posX: number = position.x;
      const posY: number = position.y;
      const posZ: number = position.z;
      const wantRoom: boolean = room !== undefined;
      for (let k: number = 0; k < probes.length; k++) {
        const probe: IAutoMovieVector3 = probes[k]!;
        const lx: number = posX + m00 * probe.x + m01 * probe.y + m02 * probe.z;
        const ly: number = posY + m10 * probe.x + m11 * probe.y + m12 * probe.z;
        const lz: number = posZ + m20 * probe.x + m21 * probe.y + m22 * probe.z;
        let local: IAutoMovieVector3 | undefined;
        let deepest: number = peak;
        let roomy: number = -Infinity;
        for (let s: number = 0; s < shapeCount; s++) {
          if (!wantRoom) {
            const b: number = s * 6;
            if (
              lx < bounds[b]! ||
              lx > bounds[b + 3]! ||
              ly < bounds[b + 1]! ||
              ly > bounds[b + 4]! ||
              lz < bounds[b + 2]! ||
              lz > bounds[b + 5]!
            )
              continue;
          }
          const ball: IHumanAuditProbeBall = balls[s]!;
          const bx: number = lx - ball.centre.x;
          const by: number = ly - ball.centre.y;
          const bz: number = lz - ball.centre.z;
          const squared: number = bx * bx + by * by + bz * bz;
          const ordinary: boolean = squared >= 2 ** -1000 && squared <= 2 ** 1000;
          if (!wantRoom && ordinary && squared >= ball.outsideSquared) continue;
          const apart: number = ordinary
            ? Math.sqrt(squared)
            : AutoMovieCoreVector3.distance(
                (local ??= { x: lx, y: ly, z: lz }),
                ball.centre,
              );
          if (wantRoom) roomy = Math.max(roomy, ball.radius - apart);
          if (apart >= ball.radius) continue;
          const distance: AutoMovieCorePhysics.SegmentDistance | undefined =
            distances[s];
          if (distance !== undefined) {
            const point: IAutoMovieVector3 = (local ??= { x: lx, y: ly, z: lz });
            deepest = Math.max(deepest, -distance(point, point));
            continue;
          }
          const planes: Float64Array = localHulls[s]!;
          let inside: number = Infinity;
          const planeLen: number = planes.length;
          for (let f: number = 0; f < planeLen; f += 4) {
            const d: number =
              planes[f + 3]! -
              (planes[f]! * lx + planes[f + 1]! * ly + planes[f + 2]! * lz);
            if (d < inside) {
              inside = d;
              if (inside <= deepest) break;
            }
          }
          if (inside !== Infinity && inside > deepest) deepest = inside;
        }
        if (out === undefined) peak = deepest;
        else out[k] = deepest;
        if (wantRoom) room![k] = roomy;
      }
      return peak;
    };
  };
}
