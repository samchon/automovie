import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigRoomOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigRange,
} from "@automovie/interface";

import { CLIP_DEGENERATE } from "./CLIP_DEGENERATE";
import type { IClipMotion } from "./IClipMotion";
import { solveJointAngles } from "./solveJointAngles";

/**
 * Default angular stop tolerance (degrees) for non-convex ball-border clamping when no caller
 * tolerance is passed: one tenth of the standard 0.1 degree angle tolerance.
 */
const DEFAULT_ANGLE_TOLERANCE: number = 0.01;

/**
 * Bring the turning coordinates of a joint into their ranges.
 *
 * The one that is farthest outside is set to its bound and held, and the others are
 * found again as near to the attitude as they then come. This ends after as many rounds
 * as there are coordinates. The swing of a ball is shortened along itself onto its
 * border, and its twist is set to its bound.
 *
 * @param range The range of a coordinate at given degrees of all of them.
 * @param angleTolerance Angular tolerance in degrees for locating a non-convex border crossing.
 * @returns The degrees and by how many each coordinate was cut.
 */
export function clampJointAngles(
  motion: IClipMotion,
  wanted: IAutoMovieQuaternion,
  held: readonly boolean[],
  angles: readonly number[],
  range: (index: number, angles: readonly number[]) => IAutoMovieRigRange,
  angleTolerance: number = DEFAULT_ANGLE_TOLERANCE,
): { readonly angles: readonly number[]; readonly cut: readonly number[] } {
  const cut: number[] = angles.map(() => 0);
  let values: number[] = [...angles];
  const bring = (index: number): void => {
    let { least, most } = range(index, values);
    const samples = motion.limits?.twistBySwing;
    if (index === 2 && samples?.length) {
      const measured = AutoMovieGeometryRigRoomOperations.twistRoom(samples, values[0]!, values[1]!).range;
      least = Math.max(least, measured.least);
      most = Math.min(most, measured.most);
    }
    const value: number = Math.min(most, Math.max(least, values[index]!));
    cut[index] = Math.abs(value - values[index]!);
    values[index] = value;
  };
  if (motion.ball) {
    const ball = motion.limits;
    if (ball?.border) {
      const bounds = { x: range(0, values), y: range(1, values) };
      const [x, y] = AutoMovieGeometryRigRoomOperations.holdSwing(
        ball,
        bounds,
        Math.max(bounds.x.least, Math.min(bounds.x.most, values[0]!)),
        Math.max(bounds.y.least, Math.min(bounds.y.most, values[1]!)),
      );
      values[0] = x;
      values[1] = y;
      // With a tilted pole the arc back to the border can leave an axis
      // range. Intersect the segment from the admitted rest with the axis box
      // in closed form, and only refine along the ray if a non-convex border dent
      // excludes the box exit point.
      if (
        x < bounds.x.least ||
        x > bounds.x.most ||
        y < bounds.y.least ||
        y > bounds.y.most
      ) {
        const rx: number = ball.x.rest;
        const ry: number = ball.y.rest;
        const dx: number = x - rx;
        const dy: number = y - ry;
        let tBox: number = 1;
        if (dx > 0) tBox = Math.min(tBox, (bounds.x.most - rx) / dx);
        else if (dx < 0) tBox = Math.min(tBox, (bounds.x.least - rx) / dx);
        if (dy > 0) tBox = Math.min(tBox, (bounds.y.most - ry) / dy);
        else if (dy < 0) tBox = Math.min(tBox, (bounds.y.least - ry) / dy);
        tBox = Math.max(0, Math.min(1, tBox));
        const aBox: number = Math.min(bounds.x.most, Math.max(bounds.x.least, rx + dx * tBox));
        const bBox: number = Math.min(bounds.y.most, Math.max(bounds.y.least, ry + dy * tBox));
        const atBox = AutoMovieGeometryRigRoomOperations.swingOf(ball, bounds, aBox, bBox);
        if (tBox === 0 || atBox.share <= 1) {
          values[0] = aBox;
          values[1] = bBox;
        } else {
          const span: number = Math.max(Math.abs(dx), Math.abs(dy));
          const stop: number = span > 0 && angleTolerance > 0
            ? Math.min(tBox, angleTolerance / span)
            : 0;
          let low: number = 0;
          let high: number = tBox;
          // Safeguarded Newton using swingOf's analytic directional derivative, falling back to midpoint.
          let curT: number = tBox;
          let curShare: number = atBox.share;
          let curSlopes = atBox.slopes;
          for (let i: number = 0; i < 32 && high - low > stop; ++i) {
            let next: number = (low + high) / 2;
            if (curSlopes.length > 0) {
              const s = curSlopes[0]!;
              const df: number = s.x * dx + s.y * dy;
              if (df !== 0) {
                const candidate: number = curT - (curShare - 1) / df;
                if (candidate > low && candidate < high) next = candidate;
              }
            }
            if (next === low || next === high) break;
            const probe = AutoMovieGeometryRigRoomOperations.swingOf(ball, bounds, rx + dx * next, ry + dy * next);
            curT = next;
            curShare = probe.share;
            curSlopes = probe.slopes;
            if (probe.share <= 1) {
              low = next;
              // If Newton just landed on the feasible side near the root, verify `low + stop` once to certify width <= stop.
              const check: number = low + stop;
              if (check < high) {
                const above = AutoMovieGeometryRigRoomOperations.swingOf(ball, bounds, rx + dx * check, ry + dy * check);
                if (above.share > 1) {
                  high = check;
                  break;
                }
                low = check;
                curT = check;
                curShare = above.share;
                curSlopes = above.slopes;
              }
            } else {
              high = next;
            }
          }
          values[0] = Math.min(bounds.x.most, Math.max(bounds.x.least, rx + dx * low));
          values[1] = Math.min(bounds.y.most, Math.max(bounds.y.least, ry + dy * low));
        }
      }
      cut[0] = Math.abs(angles[0]! - values[0]!);
      cut[1] = Math.abs(angles[1]! - values[1]!);
      bring(2);
      return { angles: values, cut };
    }
    const shares: number[] = [0, 1].map((index) => {
      const { least, most } = range(index, values);
      const value: number = values[index]!;
      const bound: number = value > 0 ? most : -least;
      return value === 0 ? 0 : bound > 0 ? value / bound : Infinity;
    });
    // A side without any room gives up its part first, and the other one keeps its own.
    const closed: readonly boolean[] = shares.map(
      (share) => share === Infinity,
    );
    const length: number = AutoMovieGeometryMath.hypot(
      closed[0] ? 0 : shares[0]!,
      closed[1] ? 0 : shares[1]!,
    );
    for (const index of [0, 1]) {
      const value: number = closed[index]
        ? 0
        : length > 1
          ? values[index]! / length
          : values[index]!;
      cut[index] = Math.abs(value - values[index]!);
      values[index] = value;
    }
    bring(2);
    return { angles: values, cut };
  }
  const fixed: boolean[] = [...held];
  for (;;) {
    let farthest: number = -1;
    let excess: number = CLIP_DEGENERATE;
    values.forEach((value, index) => {
      if (fixed[index]) return;
      const { least, most } = range(index, values);
      const outside: number = Math.max(value - most, least - value);
      if (outside <= excess) return;
      excess = outside;
      farthest = index;
    });
    if (farthest < 0) break;
    bring(farthest);
    fixed[farthest] = true;
    const before: readonly number[] = values;
    values = solveJointAngles(motion, wanted, fixed, before)[0]!.angles.map((
      angle,
      index,
    ) =>
      fixed[index] ? before[index]! : angle + 360 * Math.round((before[index]! - angle) / 360));
  }
  // What is left outside is rounding.
  values.forEach((value, index) => {
    const { least, most } = range(index, values);
    if (!held[index]) values[index] = Math.min(most, Math.max(least, value));
  });
  return { angles: values, cut };
}
