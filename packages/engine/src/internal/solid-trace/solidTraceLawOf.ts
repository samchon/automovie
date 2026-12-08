import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidIntersection,
  IAutoMovieSolidTraceLaw,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";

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
  const n: AutoMovieVector3Tuple | null = AutoMovieEngineSolidVector.unit(
    parameter.normal,
  );
  if (n === null) return null;
  const axis: AutoMovieVector3Tuple | null = AutoMovieEngineSolidVector.unit(
    AutoMovieEngineSolidVector.sub(
      parameter.reference,
      AutoMovieEngineSolidVector.scale(
        n,
        AutoMovieEngineSolidVector.dot(parameter.reference, n),
      ),
    ),
  );
  if (axis === null) return null;
  // Bound after the refusal, so the hoisted readers below see a present axis.
  const e1: AutoMovieVector3Tuple = axis;
  const e2: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(n, e1);
  const c: AutoMovieVector3Tuple = parameter.centre;
  function d(t: number): AutoMovieVector3Tuple {
    return AutoMovieEngineSolidVector.add(
      AutoMovieEngineSolidVector.scale(e1, Math.cos(t)),
      AutoMovieEngineSolidVector.scale(e2, Math.sin(t)),
    );
  }
  function m(t: number): AutoMovieVector3Tuple {
    return AutoMovieEngineSolidVector.add(
      AutoMovieEngineSolidVector.scale(e1, -Math.sin(t)),
      AutoMovieEngineSolidVector.scale(e2, Math.cos(t)),
    );
  }
  return {
    g: (p: AutoMovieVector3Tuple, _phi: number, t: number): number =>
      AutoMovieEngineSolidVector.dot(AutoMovieEngineSolidVector.sub(p, c), m(t)),
    grad: (t: number): [AutoMovieVector3Tuple, number] => [m(t), 0],
    gt: (p: AutoMovieVector3Tuple, t: number): number =>
      -AutoMovieEngineSolidVector.dot(AutoMovieEngineSolidVector.sub(p, c), d(t)),
    extra: (
      p: AutoMovieVector3Tuple,
      dp: AutoMovieVector3Tuple,
      t: number,
    ): number => -2 * AutoMovieEngineSolidVector.dot(dp, d(t)) - AutoMovieEngineSolidVector.dot(AutoMovieEngineSolidVector.sub(p, c), m(t)),
    angle: (p: AutoMovieVector3Tuple): number =>
      Math.atan2(AutoMovieEngineSolidVector.dot(AutoMovieEngineSolidVector.sub(p, c), e2), AutoMovieEngineSolidVector.dot(AutoMovieEngineSolidVector.sub(p, c), e1)),
  };
}
