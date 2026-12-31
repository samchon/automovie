import { AutoMovieGeometryPlanarGeometry } from "@automovie/geometry";
import type { IAutoMovieVector2 } from "@automovie/interface";

import type { ISurfaceChart } from "./ISurfaceChart";
import { boundVector } from "./boundVector";

/**
 * The plane of a site with its normal along `+Y`, whose coordinates are x and z.
 *
 * @param border Its outline, the rim of a round one, or `null` for a plane without an end.
 */
export function chartFlat(
  border: readonly { readonly x: number; readonly z: number }[] | IRim | null,
): ISurfaceChart {
  const ring: readonly IAutoMovieVector2[] | null = border === null || "radius" in border
    ? null
    : border.map(({ x, z }) => ({ x, y: z }));
  const inside = (x: number, y: number): boolean => ring === null ||
    AutoMovieGeometryPlanarGeometry.placeInRing({ x, y }, ring) >= 0;
  /** Metres from a place in the plane to the surface. */
  const beyond = (x: number, y: number): number => {
    if (border === null) return 0;
    if ("radius" in border) {
      const dx = x - border.x;
      const dy = y - border.z;
      return Math.max(0, Math.sqrt(dx * dx + dy * dy) - border.radius);
    }
    if (inside(x, y)) return 0;
    return Math.min(...ring!.map((from, index) => {
      const to: IAutoMovieVector2 = ring![(index + 1) % ring!.length]!;
      const [u, v]: readonly [number, number] = [to.x - from.x, to.y - from.y];
      const share: number = Math.min(1, Math.max(0, ((x - from.x) * u + (y - from.y) * v) / (u * u + v * v)));
      const dx = x - from.x - share * u;
      const dy = y - from.y - share * v;
      return Math.sqrt(dx * dx + dy * dy);
    }));
  };
  return {
    locate: ({ along, across = 0 }) => {
      const out: number = beyond(along, across);
      // A place on the border itself lies on the surface.
      return { at: [along, across], out: out > ROUNDING * Math.max(Math.abs(along), Math.abs(across)) ? out : 0 };
    },
    enter: ({ x, y, z }) => ({ at: [x, z], miss: Math.max(Math.abs(y), beyond(x, z)) }),
    turn: (_, { x, z }) => [x, z],
    lift: ([x, z], [a, b]) => ({ place: { x: x!, y: 0, z: z! }, rate: { x: a!, y: 0, z: b! } }),
    up: () => ({ direction: { x: 0, y: 1, z: 0 }, change: { x: 0, y: 0, z: 0 } }),
    bounds: (terms, from, to) => ({ place: boundVector(terms, from, to), up: [1, 0, 0, 0, 0] }),
    period: null, widest: null, breaks: [],
    outside: ([x0, y0], [x1, y1]) => {
      if (!ring) return 0;
      const [x, y]: readonly [number, number] = [x1! - x0!, y1! - y0!];
      const shares: number[] = [0, 1];
      ring.forEach((from, index) => {
        const to: IAutoMovieVector2 = ring[(index + 1) % ring.length]!;
        const [u, v]: readonly [number, number] = [to.x - from.x, to.y - from.y];
        const across: number = x * v - y * u;
        if (across === 0) return;
        const [way, edge]: readonly [number, number] = [
          ((from.x - x0!) * v - (from.y - y0!) * u) / across, ((from.x - x0!) * y - (from.y - y0!) * x) / across,
        ];
        if (way > 0 && way < 1 && edge >= 0 && edge <= 1) shares.push(way);
      });
      shares.sort((a, b) => a - b);
      let out: number = 0;
      for (let index: number = 1; index < shares.length; ++index) {
        const middle: number = (shares[index]! + shares[index - 1]!) / 2;
        // A way along the border itself lies on the surface.
        if (
          beyond(x0! + middle * x, y0! + middle * y) > ROUNDING * Math.sqrt(x * x + y * y)
        )
          out += shares[index]! - shares[index - 1]!;
      }
      return out * Math.sqrt(x * x + y * y);
    },
  };
}

/** Share of a length below which a distance is rounding. */
const ROUNDING = 1e-9;

/** A round border in the plane of a site. */
interface IRim {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
}
