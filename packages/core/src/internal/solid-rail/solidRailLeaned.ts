import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../geometry/solid/AutoMovieCoreSolidVector";
import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import { SOLID_RAIL_LEAN } from "./SOLID_RAIL_LEAN";

/**
 * Lean the unit square chart direction `e` along the station line, in place.
 *
 * With x and y the station direction's parts square to and along the curve,
 * the lean's tangent is `x y / (x^2 + LEAN^2)`: the station line's `y / x`
 * where it crosses well, nothing where it runs along, its sign turning over
 * continuously. The share kept scales the tangent.
 */
export function solidRailLeaned(
  j: ISolidSurfaceJet1,
  e: [number, number],
  share: number,
): void {
  const d: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.combine([
    [e[0], j.u],
    [e[1], j.v],
  ]);
  const n: AutoMovieVector3Tuple | null = AutoMovieCoreSolidVector.unit(
    AutoMovieCoreSolidVector.cross(j.u, j.v),
  );
  const u: AutoMovieVector3Tuple | null = AutoMovieCoreSolidVector.unit(j.u);
  if (n === null || u === null) return;
  const t: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.cross(n, d);
  const x: number = AutoMovieCoreSolidVector.dot(u, d);
  const y: number = AutoMovieCoreSolidVector.dot(u, t);
  const lean: number = (share *
    x *
    y) /
    (x * x +
    SOLID_RAIL_LEAN * SOLID_RAIL_LEAN);
  const way: AutoMovieVector3Tuple = [
    d[0] + lean * t[0],
    d[1] + lean * t[1],
    d[2] + lean * t[2],
  ];
  const chart: [number, number] | null = AutoMovieCoreSolidVector.solve2(
    AutoMovieCoreSolidVector.dot(j.u, j.u),
    AutoMovieCoreSolidVector.dot(j.u, j.v),
    AutoMovieCoreSolidVector.dot(j.u, j.v),
    AutoMovieCoreSolidVector.dot(j.v, j.v),
    [
      AutoMovieCoreSolidVector.dot(way, j.u),
      AutoMovieCoreSolidVector.dot(way, j.v),
    ],
  );
  if (chart === null) return;
  const speed: number = AutoMovieCoreSolidVector.norm(way);
  e[0] = chart[0] / speed;
  e[1] = chart[1] / speed;
}
