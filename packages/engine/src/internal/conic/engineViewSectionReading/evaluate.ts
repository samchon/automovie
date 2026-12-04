import type { IAutoMovieConicArcField, IAutoMovieConicFieldJet, IAutoMovieConicHermite, IAutoMovieViewConic, IAutoMovieViewSectionField } from "@automovie/interface";
import { AutoMovieEngineConicArcField } from "../../../geometry/AutoMovieEngineConicArcField";
import { AutoMovieEngineConicHermiteField } from "../../../geometry/AutoMovieEngineConicHermiteField";

export function evaluate(
  prepared: IAutoMovieViewSectionField.IPrepared,
  ray: IAutoMovieViewConic.IRay,
): IAutoMovieViewSectionField.IRead {
  if (
    ray === null ||
    ray === undefined ||
    ray.quarter < 0 ||
    ray.quarter >= 4 ||
    (ray.kind !== "conic" && ray.kind !== "start" && ray.kind !== "end") ||
    ray.point.length !== 2 ||
    ray.tangent.length !== 2 ||
    ray.radial.length !== 3 ||
    (ray.kind === "conic" && ray.native === null) ||
    (ray.kind !== "conic" &&
      ray.position === "interior" &&
      ray.clock === null)
  )
    return failure(
      "The section field has no supported same-geometry numeric ray descriptor.",
    );
  const quarter: IAutoMovieViewConic.IQuarter<IAutoMovieConicFieldJet.IJet> =
    prepared.source.quarters[ray.quarter]!;
  let reading:
    | IAutoMovieConicArcField.IReading
    | IAutoMovieConicArcField.IFailure;
  if (ray.kind === "conic")
    reading = AutoMovieEngineConicArcField.read(
      quarter.extents,
      quarter.shoulder,
      ray,
    );
  else {
    const patch: IAutoMovieConicHermite.IPatch<IAutoMovieConicFieldJet.IJet> | null =
      ray.kind === "start" ? quarter.start : quarter.end;
    if (patch === null)
      return failure(
        "The selected G2 piece has no corresponding source preparation.",
      );
    reading = AutoMovieEngineConicHermiteField.read(patch, ray);
  }
  return !reading.success ? reading : lift(reading);
}

/*
 * Convert the original numerical premise into its named failure record.
 */
function failure(detail: string): IAutoMovieConicArcField.IFailure {
  return { success: false, detail };
}

/*
 * Keep signed curvature products in logarithmic scale until the original final
 * exponential.
 */
function curvatureProduct(
  logCurvature: number,
  a: number,
  b: number = 1,
): number {
  if (a === 0 || b === 0) return 0;
  return (
    Math.sign(a) *
    Math.sign(b) *
    Math.exp(logCurvature + Math.log(Math.abs(a)) + Math.log(Math.abs(b)))
  );
}

/*
 * Remove the material clock with the unchanged normal shape-derivative formula.
 */
function lift(
  reading: IAutoMovieConicArcField.IReading,
): IAutoMovieViewSectionField.IRead {
  const [x, y]: readonly [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet] = reading.point;
  const tx: readonly [number, number, number] = reading.tangent[0];
  const ty: readonly [number, number, number] = reading.tangent[1];
  const length: number = Math.hypot(x[0], y[0]);
  const ex: number = x[0] / length;
  const ey: number = y[0] / length;
  const nx: number = ty[0];
  const ny: number = -tx[0];
  const B: number = nx * ex + ny * ey;
  if (length <= 0 || B <= 0)
    return failure(
      "The section field has no positive point norm and outward ray denominator.",
    );
  const A: number = tx[0] * ex + ty[0] * ey;
  const first: number = (nx * x[1] + ny * y[1]) / B;
  const slide: number = first * A - (tx[0] * x[1] + ty[0] * y[1]);
  const turn: number = nx * tx[1] + ny * ty[1];
  const second: number =
    (nx * x[3] +
      ny * y[3] +
      2 * turn * slide -
      curvatureProduct(reading.logCurvature, slide, slide)) /
    B;
  const mixed: number =
    (first * A) / B +
    (reading.radial[0] *
      (turn - curvatureProduct(reading.logCurvature, slide))) /
      B /
      B;
  const result: IAutoMovieViewSectionField.IRadialJet = [
    reading.radial[0],
    first,
    reading.radial[1],
    second,
    mixed,
    reading.radial[2],
  ];
  return { success: true, value: result };
}
