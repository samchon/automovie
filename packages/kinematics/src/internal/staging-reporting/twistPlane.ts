import type {
  IAutoMovieRigJointBall,
  IAutoMovieRigRange,
} from "@automovie/interface";

import type { ILeadPlane } from "./ILeadPlane";

/**
 * One bound of a twist at a swing, as the plane that holds around it.
 *
 * Between the measured swings it is the plane through the three around it, of their
 * triangulation by empty circles (Delaunay). Of all triangles that hold a swing its own one has
 * the least mean square of its corners there, because the squares lie on a paraboloid whose
 * lower hull is that triangulation. Outside of all samples the bound at the nearest place
 * between them holds.
 */
export function twistPlane(
  samples: readonly IAutoMovieRigJointBall.ITwist[],
  of: keyof IAutoMovieRigRange,
  x: number,
  y: number,
): ILeadPlane {
  let [best, least]: [ILeadPlane | null, number] = [null, Infinity];
  for (const [index, a] of samples.entries())
    for (const [step, b] of samples.slice(index + 1).entries())
      for (const c of samples.slice(index + step + 2)) {
        const [bx, by, cx, cy, px, py] = [
          b.x - a.x,
          b.y - a.y,
          c.x - a.x,
          c.y - a.y,
          x - a.x,
          y - a.y,
        ];
        const area: number = bx * cy - by * cx;
        if (area === 0) continue;
        const [second, third] = [
          (px * cy - py * cx) / area,
          (bx * py - by * px) / area,
        ];
        if (second < 0 || third < 0 || second + third > 1) continue;
        // The mean square is counted from the swing itself, where it differs by the same number for all.
        const spread: number =
          (1 - second - third) * (px ** 2 + py ** 2) +
          second * ((b.x - x) ** 2 + (b.y - y) ** 2) +
          third * ((c.x - x) ** 2 + (c.y - y) ** 2);
        if (spread >= least) continue;
        const [u, v] = [b.range[of] - a.range[of], c.range[of] - a.range[of]];
        const [alongX, alongY] = [
          (u * cy - v * by) / area,
          (v * bx - u * cx) / area,
        ];
        best =
          { base: a.range[of] - alongX * a.x - alongY * a.y, slopes: [alongX, alongY] };
        least = spread;
      }
  return best ?? besidePlane(samples, of, x, y);
}

/** The bound at the nearest place on a line between two samples, which is that at a corner beyond its ends. */
function besidePlane(
  samples: readonly IAutoMovieRigJointBall.ITwist[],
  of: keyof IAutoMovieRigRange,
  x: number,
  y: number,
): ILeadPlane {
  let [nearest, away]: [ILeadPlane, number] = [
    { base: samples[0]!.range[of], slopes: [0, 0] },
    Infinity,
  ];
  for (const [index, a] of samples.entries())
    for (const b of samples.slice(index)) {
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      const length: number = dx ** 2 + dy ** 2;
      const share: number = length === 0
        ? 0
        : ((x - a.x) * dx + (y - a.y) * dy) / length;
      const part: number = share <= 0 ? 0 : share >= 1 ? 1 : share;
      const distance: number = (x -
        a.x -
        part * dx) ** 2 +
        (y -
        a.y -
        part * dy) ** 2;
      if (distance >= away) continue;
      away = distance;
      const [from, to] = [a.range[of], b.range[of]];
      const slope: number = part > 0 && part < 1 ? (to - from) / length : 0;
      nearest =
        { base: (part === 1 ? to : from) - slope * (dx * a.x + dy * a.y), slopes: [slope * dx, slope * dy] };
    }
  return nearest;
}
