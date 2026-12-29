import { AutoMovieGeometryMath as M, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";

import type { IHumanLimbTube } from "./IHumanLimbTube";

/**
 * Carry the back of the foot from the instep across the measured ball to
 * the closing section under the webs. The intervening section sizes the
 * sides and sole. Following its centre on top as well makes a transverse
 * ledge. Keep all three dorsal heights and both outside tangents.
 *
 * Work in the fitted section before grounding. The displacement is radial,
 * so the carrier and the toes read the same section on the same ray.
 */
export function leadHumanForefoot(
  foot: IHumanLimbTube, from: number, ball: number, to: number,
): IHumanLimbTube {
  const height = (place: number): number => {
    const { origin, front } = foot.frame(place);
    return V.dot(V.sub(foot.at(place, 90), origin), front);
  };
  const start = height(from);
  const middle = height(ball);
  const end = height(to);
  const before = (middle - start) / (ball - from);
  const after = (end - middle) / (to - ball);
  // A measured extremum keeps its own profile. Else the harmonic mean
  // has the sign of both spans and is bounded by twice the smaller slope.
  if (!(before < 0 && after < 0)) return foot;
  const slope = 2 * before * after / (before + after);
  const step = 1e-4;
  const incoming = (start - height(from - step)) / step;
  const outgoing = (height(to + step) - end) / step;
  if (incoming > 0 || outgoing > 0) return foot;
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
  const closing = span(ball, to, middle, end, slope / after, outgoing / after);
  let previous: number | undefined;
  let change = 0;
  const lift = (place: number): number => {
    if (place === previous) return change;
    previous = place;
    change = (place < ball ? approach(place) : closing(place)) - height(place);
    return change;
  };
  return {
    ...foot,
    at: (place, direction) => {
      const own = foot.at(place, direction);
      if (place <= from || place >= to || place === ball) return own;
      const angle = direction * Math.PI / 180;
      const up = M.sin(angle);
      if (up <= 0) return own;
      const { side, front } = foot.frame(place);
      const ray = V.combine([[M.cos(angle), side], [up, front]]);
      // Vanish with zero slope on both sides, leaving the entire sole.
      return V.add(own, V.scale(ray, up * up * lift(place)));
    },
    over: (point, place, contact) => {
      if (place <= from || place >= to || place === ball) return foot.over(point, place, contact);
      let shift = 0;
      const gap = foot.over(point, place, (skin, centre) => {
        const ray = centre && V.unit(V.sub(skin, centre));
        if (!ray) return contact?.(skin, centre);
        const up = V.dot(ray, foot.frame(place).front);
        if (up > 0) shift = up * up * lift(place);
        contact?.(shift === 0 ? skin : V.add(skin, V.scale(ray, shift)), centre);
      });
      return gap - shift;
    },
  };
}
