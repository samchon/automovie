import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieStagedSamplePresent } from "@automovie/interface";
import { AutoMovieKinematicsStagedSampling } from "@automovie/kinematics";

/**
 * Find the link or the coordinate of a body that changes most between two states.
 *
 * All links are compared, because a body whose root stays can still jump with a
 * limb. For rotations, unit-quaternion inner products are compared directly so
 * `acos` runs once for the winning link instead of once per link; for
 * translations, squared Euclidean distances are compared so `sqrt` runs once
 * for the winning link.
 *
 * @param component `rotation` in radians and `translation` in metres compare the
 *   links in the world, `values` the coordinates in their own units.
 * @param only Numbers of the links or coordinates to compare. Absent, all.
 * @returns Its number and the change. The number is -1 when nothing was compared.
 */
export function compareBodies(
  before: Pick<IAutoMovieStagedSamplePresent, "frames" | "values">,
  after: Pick<IAutoMovieStagedSamplePresent, "frames" | "values">,
  component: "rotation" | "translation" | "values",
  only?: readonly number[],
): { readonly number: number; readonly change: number } {
  const count: number = only?.length ??
    (component === "values" ? before.values.length : before.frames.length / 7);
  if (count === 0) return { number: -1, change: 0 };

  if (component === "values") {
    const beforeValues = before.values;
    const afterValues = after.values;
    let number: number = -1;
    let change: number = 0;
    for (let n: number = 0; n < count; ++n) {
      const i: number = only ? only[n]! : n;
      const step: number = Math.abs(afterValues[i]! - beforeValues[i]!);
      if (number !== -1 && step <= change) continue;
      number = i;
      change = step;
    }
    return { number, change };
  }

  const beforeFrames = before.frames;
  const afterFrames = after.frames;

  if (component === "translation") {
    let number: number = -1;
    let bestSq: number = -1;
    let overflowed: boolean = false;
    let bestDist: number = -1;
    for (let n: number = 0; n < count; ++n) {
      const i: number = only ? only[n]! : n;
      const base: number = i * 7;
      const dx: number = afterFrames[base]! - beforeFrames[base]!;
      const dy: number = afterFrames[base + 1]! - beforeFrames[base + 1]!;
      const dz: number = afterFrames[base + 2]! - beforeFrames[base + 2]!;
      if (!overflowed) {
        const sq: number = dx * dx + dy * dy + dz * dz;
        if (sq < Infinity && (sq > 0 || (dx === 0 && dy === 0 && dz === 0))) {
          if (number !== -1 && sq <= bestSq) continue;
          number = i;
          bestSq = sq;
          continue;
        }
        overflowed = true;
        bestDist =
          number === -1
            ? -1
            : AutoMovieGeometryVector3.distance(
                AutoMovieKinematicsStagedSampling.linkFrame(before, number)
                  .position,
                AutoMovieKinematicsStagedSampling.linkFrame(after, number)
                  .position,
              );
      }
      const dist: number = AutoMovieGeometryVector3.distance(
        { x: beforeFrames[base]!, y: beforeFrames[base + 1]!, z: beforeFrames[base + 2]! },
        { x: afterFrames[base]!, y: afterFrames[base + 1]!, z: afterFrames[base + 2]! },
      );
      if (number !== -1 && dist <= bestDist) continue;
      number = i;
      bestDist = dist;
    }
    return {
      number,
      change: AutoMovieGeometryVector3.distance(
        AutoMovieKinematicsStagedSampling.linkFrame(before, number).position,
        AutoMovieKinematicsStagedSampling.linkFrame(after, number).position,
      ),
    };
  }

  let number: number = -1;
  let smallestAbsDot: number = 2;
  for (let n: number = 0; n < count; ++n) {
    const i: number = only ? only[n]! : n;
    const base: number = i * 7 + 3;
    const absDot: number = normalizedQuaternionAbsDot(
      beforeFrames[base]!,
      beforeFrames[base + 1]!,
      beforeFrames[base + 2]!,
      beforeFrames[base + 3]!,
      afterFrames[base]!,
      afterFrames[base + 1]!,
      afterFrames[base + 2]!,
      afterFrames[base + 3]!,
    );
    if (number !== -1 && absDot >= smallestAbsDot) continue;
    number = i;
    smallestAbsDot = absDot;
  }
  return {
    number,
    change: AutoMovieGeometryQuaternion.angleAfterNormalize(
      AutoMovieKinematicsStagedSampling.linkFrame(before, number).rotation,
      AutoMovieKinematicsStagedSampling.linkFrame(after, number).rotation,
    ),
  };
}

/**
 * Absolute inner product of two normalized quaternions (`|dot(norm(a), norm(b))|`),
 * which is strictly decreasing with shortest rotation angle `2 * acos(|dot|)`.
 * Zero-norm quaternions normalize to identity `(0, 0, 0, 1)`, matching
 * `AutoMovieGeometryQuaternion.angleAfterNormalize`.
 */
function normalizedQuaternionAbsDot(
  ax: number,
  ay: number,
  az: number,
  aw: number,
  bx: number,
  by: number,
  bz: number,
  bw: number,
): number {
  const aScale: number = Math.max(
    Math.abs(ax),
    Math.abs(ay),
    Math.abs(az),
    Math.abs(aw),
  );
  let nax: number = 0;
  let nay: number = 0;
  let naz: number = 0;
  let naw: number = 1;
  if (aScale > 0) {
    const sx: number = ax / aScale;
    const sy: number = ay / aScale;
    const sz: number = az / aScale;
    const sw: number = aw / aScale;
    const inv: number = 1 / Math.sqrt(sx * sx + sy * sy + sz * sz + sw * sw);
    nax = sx * inv;
    nay = sy * inv;
    naz = sz * inv;
    naw = sw * inv;
  }
  const bScale: number = Math.max(
    Math.abs(bx),
    Math.abs(by),
    Math.abs(bz),
    Math.abs(bw),
  );
  let nbx: number = 0;
  let nby: number = 0;
  let nbz: number = 0;
  let nbw: number = 1;
  if (bScale > 0) {
    const sx: number = bx / bScale;
    const sy: number = by / bScale;
    const sz: number = bz / bScale;
    const sw: number = bw / bScale;
    const inv: number = 1 / Math.sqrt(sx * sx + sy * sy + sz * sz + sw * sw);
    nbx = sx * inv;
    nby = sy * inv;
    nbz = sz * inv;
    nbw = sw * inv;
  }
  const dot: number = Math.abs(nax * nbx + nay * nby + naz * nbz + naw * nbw);
  return dot > 1 ? 1 : dot;
}
