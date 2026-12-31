import type {
  AutoMovieVector3Tuple,
  IAutoMoviePlaneFrame,
} from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import { differentiateBernsteinVector } from "../bernstein-polynomials/differentiateBernsteinVector";
import { evaluateBernsteinVector } from "../bernstein-polynomials/evaluateBernsteinVector";
import {
  atan2Binary64,
  cosBinary64,
  hypotBinary64,
  tanBinary64,
} from "../binary64/binary64Operations";
import { squareOf } from "../scalar-arithmetic/squareOf";
import type { ISectionPlace } from "./ISectionPlace";
import type { ISectionSpan } from "./ISectionSpan";

/**
 * Carry sections from one plane frame to the next, or tell why they cannot be.
 *
 * The axes turn about the one axis that takes the first frame into the second.
 * Each follows the cubic whose handles are `4/3 tan(angle/4)` of the radius, so
 * it stays within 0.03 percent of its circle for a quarter turn. The origin
 * leaves and arrives square to the sections, with the handles of the arc that
 * joins them; without a turn they are a third of the way.
 *
 * L. Dokken et al., Good approximation of circles by curvature-continuous
 * Bézier curves, Computer Aided Geometric Design 7, 1990.
 */
export function framedSectionSpan(
  from: IAutoMoviePlaneFrame,
  to: IAutoMoviePlaneFrame,
): ISectionSpan | string {
  const way: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(to.origin, from.origin);
  // u cross v is the frame's own normal; the sections advance against it.
  if (AutoMovieGeometrySolidVector.dot(way, from.n) >= 0 || AutoMovieGeometrySolidVector.dot(way, to.n) >= 0)
    return "each frame must lie ahead of the one before it, against both normals";
  // For a turn by an angle about a unit axis, half the sum of each axis crossed
  // with its image is the axis times the sine.
  const twice: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
    AutoMovieGeometrySolidVector.add(AutoMovieGeometrySolidVector.cross(from.u, to.u), AutoMovieGeometrySolidVector.cross(from.v, to.v)),
    AutoMovieGeometrySolidVector.cross(from.n, to.n),
  );
  const sine: number = AutoMovieGeometrySolidVector.norm(twice) / 2;
  const cosine: number =
    (AutoMovieGeometrySolidVector.dot(from.u, to.u) + AutoMovieGeometrySolidVector.dot(from.v, to.v) + AutoMovieGeometrySolidVector.dot(from.n, to.n) - 1) / 2;
  // Near half a turn the sine is small, and so is all that tells the axis.
  if (cosine < 0 && sine <= Math.sqrt(Number.EPSILON))
    return "two neighbouring frames half a turn apart leave the axis of the turn open";
  const handle: number = (4 / 3) * tanBinary64(atan2Binary64(sine, cosine) / 4);
  const spin: AutoMovieVector3Tuple =
    sine === 0 ? [0, 0, 0] : AutoMovieGeometrySolidVector.scale(twice, handle / (2 * sine));
  const lean: number = atan2Binary64(
    AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.cross(from.n, to.n)),
    AutoMovieGeometrySolidVector.dot(from.n, to.n),
  );
  const reach: number = AutoMovieGeometrySolidVector.norm(way) / (3 * squareOf(cosBinary64(lean / 4)));
  const axis = (key: "u" | "v"): AutoMovieVector3Tuple[] => [
    from[key],
    AutoMovieGeometrySolidVector.add(from[key], AutoMovieGeometrySolidVector.cross(spin, from[key])),
    AutoMovieGeometrySolidVector.sub(to[key], AutoMovieGeometrySolidVector.cross(spin, to[key])),
    to[key],
  ];
  const origin: AutoMovieVector3Tuple[] = [
    from.origin,
    AutoMovieGeometrySolidVector.add(from.origin, AutoMovieGeometrySolidVector.scale(from.n, -reach)),
    AutoMovieGeometrySolidVector.add(to.origin, AutoMovieGeometrySolidVector.scale(to.n, reach)),
    to.origin,
  ];
  const u: AutoMovieVector3Tuple[] = axis("u");
  const v: AutoMovieVector3Tuple[] = axis("v");
  const first = {
    origin: differentiateBernsteinVector(origin),
    u: differentiateBernsteinVector(u),
    v: differentiateBernsteinVector(v),
  };
  const at =
    (rows: Record<keyof ISectionPlace, readonly AutoMovieVector3Tuple[]>) =>
    (phase: number): ISectionPlace => ({
      origin: evaluateBernsteinVector(rows.origin, phase),
      u: evaluateBernsteinVector(rows.u, phase),
      v: evaluateBernsteinVector(rows.v, phase),
    });
  const largest = (rows: readonly AutoMovieVector3Tuple[]): number =>
    Math.max(...rows.map(AutoMovieGeometrySolidVector.norm));
  const control = (row: number): ISectionPlace => ({
    origin: origin[row]!,
    u: u[row]!,
    v: v[row]!,
  });
  return {
    controls: [control(0), control(1), control(2), control(3)],
    place: at({ origin, u, v }),
    rate: at(first),
    stretch: hypotBinary64(1, handle),
    bend: {
      origin: largest(differentiateBernsteinVector(first.origin)),
      turn: hypotBinary64(largest(first.u), largest(first.v)),
      turning: hypotBinary64(
        largest(differentiateBernsteinVector(first.u)),
        largest(differentiateBernsteinVector(first.v)),
      ),
    },
  };
}
