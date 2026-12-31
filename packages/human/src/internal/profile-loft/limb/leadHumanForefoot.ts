import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanRigFrame } from "../IHumanRigFrame";
import type { IHumanLimbTube } from "./IHumanLimbTube";

/**
 * Carry the back of the foot from the instep across the measured ball to
 * the pole under the webs. The intervening sections size the sides and
 * sole. Following their centres on top as well makes a transverse ledge.
 * Keep the instep tangent, the ball and the closing direction.
 *
 * Work in the fitted section before grounding. The displacement is radial,
 * so the carrier and the toes read the same section on the same ray.
 */
export function leadHumanForefoot(
  foot: IHumanLimbTube, from: number, ball: number, to: number,
): IHumanLimbTube {
  const height = (place: number, direction: number = 90): number => {
    const { origin, front } = foot.frame(place);
    return AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(foot.at(place, direction), origin), front);
  };
  const start = height(from);
  const middle = height(ball);
  const end = height(to);
  const before = (middle - start) / (ball - from);
  // The last sizing row precedes the pole. Forcing its height made the
  // back level off and then turn abruptly under the toes. At a round pole
  // the square of the remaining height closes linearly. Its secant gives
  // half the height secant when converted back to a slope at the ball.
  const pole = foot.reach.round?.some((cap) =>
    cap.to === to && cap.from < to && (cap.front ?? cap.power) === 2,
  );
  const after = (end - middle) / (to - ball) / (pole ? 2 : 1);
  // A measured extremum keeps its own profile. Else the harmonic mean
  // has the sign of both spans and is bounded by twice the smaller slope.
  if (!(before < 0 && after < 0)) return foot;
  const slope = 2 * before * after / (before + after);
  const step = 1e-4;
  const incoming = (start - height(from - step)) / step;
  const outgoing = pole ? 0 : (height(to + step) - end) / step;
  if (incoming > 0 || outgoing > 0) return foot;
  // The side ray is level with the fitted centre. Its height stays
  // between station values and extends linearly beyond the last one.
  // Bound each span by its lower dorsal endpoint before changing either.
  if (height(from, 0) > middle || height(ball, 0) > end || (!pole && height(to, 0) > end))
    return foot;
  for (const { place } of foot.rest?.stations ?? []) {
    if (place <= from || place >= to || place === ball) continue;
    if (height(place, 0) > (place < ball ? middle : end)) return foot;
  }
  // The closing cap can be too steep for a monotone cubic. A rational
  // quadratic Hermite span has derivative proportional to
  // a(1-t)^2 + 2t(1-t) + bt^2, with a and b the nonnegative slope ratios.
  // Thus even that cap keeps its tangent without introducing an extremum.
  const span = (low: number, high: number, y: number, z: number, a: number, b: number) =>
    (place: number): number => {
      const t = (place - low) / (high - low);
      const cross = t * (1 - t);
      return y + (z - y) * (t * t + a * cross) / (1 + (a + b - 2) * cross);
    };
  const approach = span(from, ball, start, middle, incoming / before, slope / before);
  // For a round cap, interpolate squared height with a positive rational
  // denominator. At t=0 its square root has the shared ball tangent.
  // At t=1 it closes vertically without sampling past the last section.
  const closing = pole
    ? (place: number): number => {
        const left: number = to - place;
        return end + (middle - end) * Math.sqrt(left / (left + (place - ball) * slope / after));
      }
    : span(ball, to, middle, end, slope / after, outgoing / after);
  let previous: number | undefined;
  let current: ISection | undefined;
  const section = (place: number, point?: AutoMovieVector3Tuple): ISection | undefined => {
    if (place === previous) return current;
    const frame: IHumanRigFrame = foot.frame(place);
    // A fitted centre locates the sole before any dorsal ray is drawn.
    // A carried foot may instead know the centre only at contact.
    let centre = foot.over.centre?.(place);
    if (point && centre && AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(point, centre), frame.front) <= 0) return undefined;
    const top: AutoMovieVector3Tuple = foot.at(place, 90);
    if (!centre) foot.over(top, place, (_, middle) => { centre = middle; });
    current = undefined;
    if (centre) {
      const target: number = place < ball ? approach(place) : closing(place);
      const level: number = AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(centre, frame.origin), frame.front);
      const depth: number = AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(top, centre), frame.front);
      const height: number = target - level;
      current = { frame, centre, top, height, scale: height / depth };
    }
    previous = place;
    return current;
  };
  // Invert the depth scale on the requested ray before reading the skin.
  const surface = (place: number, row: ISection, x: number, y: number): AutoMovieVector3Tuple => {
    const { frame, centre, top, scale } = row;
    const angle: number = x === 0 ? 90 : AutoMovieGeometryMath.atan2(y, scale * x) * 180 / Math.PI;
    const point: AutoMovieVector3Tuple = x === 0 ? top : foot.at(place, angle);
    const ray: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(point, centre);
    const depth: number = AutoMovieGeometrySolidVector.dot(ray, frame.front);
    const carried: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(point, AutoMovieGeometrySolidVector.scale(frame.front, (scale - 1) * depth));
    if (x === 0 || scale === 1) return carried;
    // The corner of a fitted section has equal normalized breadth and
    // depth. Keep the dorsal arc beyond it, including its inflections.
    const width: number = x > 0
      ? row.inner ??= AutoMovieGeometrySolidVector.distance(centre, foot.at(place, 0))
      : row.outer ??= AutoMovieGeometrySolidVector.distance(centre, foot.at(place, 180));
    const t: number = y * width / (Math.abs(x) * row.height);
    if (t >= 1) return carried;
    // At either side the odd part of the radius has the slope of the
    // relief. Scaling this part with the depth preserves dx/dy at the
    // sole. The reflected ray reverses the sign on the outer side too.
    const upper: number = AutoMovieGeometrySolidVector.dot(ray, frame.side);
    const lower: number = AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(foot.at(place, -angle), centre), frame.side);
    const odd: number = (upper - lower) / (upper + lower);
    const change: number = (scale - 1) * odd * AutoMovieGeometryUnitStepOperations.smootherstep(1 - t);
    // Both branches have unit derivative at zero and keep a positive radius.
    const factor: number = change < 0 ? 1 / (1 - change) : 1 + change;
    return AutoMovieGeometrySolidVector.add(centre, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(carried, centre), factor));
  };
  return {
    ...foot,
    at: (place, direction) => {
      if (place <= from || place >= to || place === ball) return foot.at(place, direction);
      const turn: number = AutoMovieGeometryMath.shortestDegrees(direction);
      if (turn <= 0 || turn === 180) return foot.at(place, direction);
      const row: ISection | undefined = section(place);
      if (!row) return foot.at(place, direction);
      if (turn === 90) return surface(place, row, 0, 1);
      const angle: number = turn * Math.PI / 180;
      return surface(place, row, AutoMovieGeometryMath.cos(angle), AutoMovieGeometryMath.sin(angle));
    },
    over: (point, place, contact) => {
      if (place <= from || place >= to || place === ball) return foot.over(point, place, contact);
      const row: ISection | undefined = section(place, point);
      if (!row) return foot.over(point, place, contact);
      const off: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(point, row.centre);
      const y: number = AutoMovieGeometrySolidVector.dot(off, row.frame.front);
      if (y <= 0) return foot.over(point, place, contact);
      const x: number = AutoMovieGeometrySolidVector.dot(off, row.frame.side);
      const skin: AutoMovieVector3Tuple = surface(place, row, x, y);
      const gap: number = AutoMovieGeometryMath.hypot(x, y) - AutoMovieGeometrySolidVector.distance(skin, row.centre);
      contact?.(skin, row.centre);
      return gap;
    },
  };
}

interface ISection {
  readonly frame: IHumanRigFrame;
  readonly centre: AutoMovieVector3Tuple;
  readonly top: AutoMovieVector3Tuple;
  readonly scale: number;
  readonly height: number;
  inner?: number;
  outer?: number;
}
