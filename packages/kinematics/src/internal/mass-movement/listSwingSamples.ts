import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IMassStretch } from "./IMassStretch";
import type { IMassTrack } from "./IMassTrack";
import type { IMassWorld } from "./IMassWorld";
import { placeStretchContacts } from "./placeStretchContacts";
import { sortSeconds } from "./sortSeconds";

/**
 * Bound the cubic interpolation of the original pendulum and its rising arc.
 * Each drive state starts a new harmonic with its own pivot. The vertical
 * carry keeps the radius and pivot of the beginning of the stretch.
 */
export function listSwingSamples(
  stretch: IMassStretch,
  initialHeight: number,
  level: IMassTrack,
  height: IMassTrack,
  world: IMassWorld,
): readonly number[] {
  const { begin, end, source: { contacts } } = stretch;
  const { frame, fall, tolerance, fine } = world;
  const drive = sortSeconds([begin, ...level.seconds.filter((t) => begin < t && t < end), end], 0);
  const knots = [...drive, ...height.seconds.filter((t) => begin < t && t < end)];
  const drop = AutoMovieGeometryVector3.mean(contacts.flatMap(({ at }) => at.corners.map(frame.enter))).y - initialHeight;
  if (drop <= 0 || fall <= 0) return knots;
  const speed = Math.sqrt(fall / drop);
  const pivotAt = (second: number): IAutoMovieVector3 | null => {
    const corners = placeStretchContacts(stretch, second, "right").flatMap(
      ({ corners }) => corners.map(frame.enter),
    );
    return corners.length ? AutoMovieGeometryVector3.mean(corners) : null;
  };
  const pivot = pivotAt(begin);
  if (!pivot) {
    world.unresolvedArc?.(begin);
    return knots;
  }
  const first = level.read(begin, "right");
  const radius = AutoMovieGeometryMath.hypot(
    first.place.x - pivot.x, first.place.z - pivot.z, pivot.y - initialHeight,
  );
  // The subdivision allowance belongs to the stretch, not to every
  // existing drive key independently.
  let remaining = 65536;
  for (let i = 1; i < drive.length; ++i) {
    const from = drive[i - 1]!;
    const to = drive[i]!;
    const axis = i === 1 ? pivot : pivotAt(from);
    if (!axis) {
      world.unresolvedArc?.(from);
      continue;
    }
    const { place, rate } = i === 1 ? first : level.read(from, "right");
    // In angular time every horizontal derivative has norm at most A.
    const amplitude = AutoMovieGeometryMath.hypot(
      place.x - axis.x, place.z - axis.z, rate.x / speed, rate.z / speed,
    );
    if (amplitude === 0) continue;
    const reach = amplitude + AutoMovieGeometryVector3.horizontalDistance(axis, pivot);
    const square = radius * radius;
    // Squaring a long arm can overflow before subtracting two radii.
    if (square === Infinity || reach >= radius) {
      world.unresolvedArc?.(from);
      continue;
    }
    const left = square - reach * reach;
    // The square-root derivative bound applies only on the smooth arc,
    // above the tenth-radius floor in prepareMassCarry.
    if (left <= 0.01 * square) {
      world.unresolvedArc?.(from);
      continue;
    }
    // Differentiate q² = R² - p·p. For n >= 1 the nth derivative of
    // p·p is bounded by 2^n times reach times A, by the product rule.
    const twice = 2 * Math.sqrt(left);
    const product = reach * amplitude;
    const one = 2 * product / twice;
    const two = (4 * product + 2 * one * one) / twice;
    const three = (8 * product + 6 * one * two) / twice;
    const four = (16 * product + 8 * one * three + 6 * two * two) / twice;
    // Hermite's position remainder is at most max|c''''| h⁴ / 384.
    // Spend half the distance budget and retain the original law at every split.
    const step = Math.sqrt(Math.sqrt(192 * tolerance / (amplitude + four))) / speed;
    const span = to - from;
    if (span <= step) continue;
    const count = Math.ceil(span / step);
    if (count > remaining || span / count <= fine) {
      world.unresolvedSwing?.(from, to, step);
      continue;
    }
    remaining -= count;
    world.work?.debit("operations", count);
    let previous = from;
    for (let part = 1; part <= count; ++part) {
      const next = part === count ? to : from + span * (part / count);
      if (next - previous <= fine || next - previous > step * Math.sqrt(Math.sqrt(2))) {
        world.unresolvedSwing?.(from, to, step);
        break;
      }
      if (part < count) knots.push(next);
      previous = next;
    }
  }
  return knots;
}
