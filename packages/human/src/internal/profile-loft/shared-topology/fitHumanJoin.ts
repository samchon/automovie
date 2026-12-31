import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { HumanQuadManifoldBuilder } from "./HumanQuadManifoldBuilder";

/**
 * Continue a skin meridian between its two exposed sections in millimetres.
 *
 * The adjacent section on each side supplies the derivative per millimetre
 * of arc. Both handles use the same physical span. On a returning profile the
 * extremum is a separate rail, never a negative advance of the interpolant.
 * All columns read immutable end sections before either neighbour is changed.
 */
export function fitHumanJoin(
  builder: HumanQuadManifoldBuilder,
  before: AutoMovieVector3Tuple,
  start: number,
  interior: readonly number[],
  end: number,
  after: AutoMovieVector3Tuple,
  band?: string,
): void {
  const a: AutoMovieVector3Tuple = builder.getPosition(start);
  const b: AutoMovieVector3Tuple = builder.getPosition(end);
  const chord: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(b, a);
  const span: number = AutoMovieGeometrySolidVector.norm(chord);
  const entering: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(a, before);
  const leaving: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(after, b);
  const left: number = AutoMovieGeometrySolidVector.norm(entering);
  const right: number = AutoMovieGeometrySolidVector.norm(leaving);
  // A zero-length neighbour supplies no direction. Use the secant there.
  const da: AutoMovieVector3Tuple = left === 0 ? chord : AutoMovieGeometrySolidVector.scale(entering, span / left);
  const db: AutoMovieVector3Tuple = right === 0 ? chord : AutoMovieGeometrySolidVector.scale(leaving, span / right);
  if (band) builder.addJoinMeridian(band,
    [a, AutoMovieGeometrySolidVector.add(a, AutoMovieGeometrySolidVector.scale(da, 1 / 3)), AutoMovieGeometrySolidVector.sub(b, AutoMovieGeometrySolidVector.scale(db, 1 / 3)), b], [start, ...interior, end], true);
  for (let i: number = 0; i < interior.length; ++i) {
    const t: number = (i + 1) / (interior.length + 1);
    const s: number = 1 - t;
    const h: number = t * t * (1 + 2 * s);
    const first: number = t * s * s;
    const last: number = -t * t * s;
    // Differentiate the complete physical handles L D on the same
    // interval. The contour coordinate is perpendicular to this
    // meridian even when adjacent stations have unequal spacing.
    const dh: number = 6 * s * t;
    const dFirst: number = s * (1 - 3 * t);
    const dLast: number = t * (3 * t - 2);
    builder.setJoinTangent(interior[i]!, [
      dh * chord[0] + dFirst * da[0] + dLast * db[0],
      dh * chord[1] + dFirst * da[1] + dLast * db[1],
      dh * chord[2] + dFirst * da[2] + dLast * db[2],
    ]);
    builder.setPositionXYZ(
      interior[i]!,
      a[0] + h * chord[0] + first * da[0] + last * db[0],
      a[1] + h * chord[1] + first * da[1] + last * db[1],
      a[2] + h * chord[2] + first * da[2] + last * db[2],
    );
  }
}
