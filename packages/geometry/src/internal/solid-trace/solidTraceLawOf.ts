import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidIntersection } from "../../geometry/solid/IAutoMovieSolidIntersection";
import type { IAutoMovieSolidTraceLaw } from "../../geometry/solid/IAutoMovieSolidTraceLaw";
import {
  atan2Binary64,
  cosBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";

export function solidTraceLawOf(
  parameter: IAutoMovieSolidIntersection.IParameter,
): IAutoMovieSolidTraceLaw.ILaw | null {
  if (parameter.kind === "arc") return null;
  if (parameter.kind === "phase")
    return {
      g: (_p: AutoMovieVector3Tuple, phi: number, t: number): number =>
        phi - t,
      grad: (): [AutoMovieVector3Tuple, number] => [[0, 0, 0], 1],
      gt: (): number => -1,
      extra: (): number => 0,
      angle: (): number => 0,
    };
  const n: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(
    parameter.normal,
  );
  if (n === null) return null;
  const axis: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(
    AutoMovieGeometrySolidVector.sub(
      parameter.reference,
      AutoMovieGeometrySolidVector.scale(
        n,
        AutoMovieGeometrySolidVector.dot(parameter.reference, n),
      ),
    ),
  );
  if (axis === null) return null;
  // Bound after the refusal, so the hoisted readers below see a present axis.
  const e1: AutoMovieVector3Tuple = axis;
  const e2: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(n, e1);
  const c: AutoMovieVector3Tuple = parameter.centre;
  function d(t: number): AutoMovieVector3Tuple {
    return AutoMovieGeometrySolidVector.add(
      AutoMovieGeometrySolidVector.scale(e1, cosBinary64(t)),
      AutoMovieGeometrySolidVector.scale(e2, sinBinary64(t)),
    );
  }
  function m(t: number): AutoMovieVector3Tuple {
    return AutoMovieGeometrySolidVector.add(
      AutoMovieGeometrySolidVector.scale(e1, -sinBinary64(t)),
      AutoMovieGeometrySolidVector.scale(e2, cosBinary64(t)),
    );
  }
  return {
    g: (p: AutoMovieVector3Tuple, _phi: number, t: number): number =>
      AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(p, c), m(t)),
    grad: (t: number): [AutoMovieVector3Tuple, number] => [m(t), 0],
    gt: (p: AutoMovieVector3Tuple, t: number): number =>
      -AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(p, c), d(t)),
    extra: (
      p: AutoMovieVector3Tuple,
      dp: AutoMovieVector3Tuple,
      t: number,
    ): number => -2 * AutoMovieGeometrySolidVector.dot(dp, d(t)) - AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(p, c), m(t)),
    angle: (p: AutoMovieVector3Tuple): number =>
      atan2Binary64(AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(p, c), e2), AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(p, c), e1)),
  };
}
