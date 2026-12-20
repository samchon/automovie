import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Solve the elbow joint centre in the humerus frame along the proximal arm
 * path run from `turnLocal` through `referenceOffset` at exact target distance
 * `targetLength` from the glenohumeral origin `(0, 0, 0)`.
 *
 * Mathematical basis (`Derived`):
 * - Ray-sphere intersection `||T + t (E - T)||^2 = L^2` yields the quadratic
 *   `a t^2 + b t + c = 0` with `a = ||E - T||^2`, `b = 2 T · (E - T)`, and
 *   `c = ||T||^2 - L^2`.
 * - Selecting the farther root `t = (-b + sqrt(b^2 - 4 a c)) / (2 a)` with `t > 0`
 *   preserves the arm path's shoulder-turn heading `E - T` (keeping the
 *   armscye caliper frame unrotated) while matching the glenohumeral-to-elbow
 *   bone length `||P|| = L` exactly.
 * - A line intersection alone does not establish reach. If the turn is on
 *   or outside the sphere (`c >= 0`) and the ray starts tangent or outward
 *   (`b >= 0`), the quadratic is strictly positive for every `t > 0`.
 */
export function solveHumanElbowOffsetOnRun(
  referenceOffset: AutoMovieVector3Tuple,
  turnLocal: AutoMovieVector3Tuple,
  targetLength: number,
): AutoMovieVector3Tuple {
  if (!(targetLength > 0 && Number.isFinite(targetLength)))
    throw new Error("upper arm length must be positive and finite");
  const run: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
    referenceOffset,
    turnLocal,
  );
  const a: number = AutoMovieGeometrySolidVector.dot(run, run);
  if (a === 0)
    throw new Error("elbow offset coincides with shoulder turn datum");
  const b: number = 2 * AutoMovieGeometrySolidVector.dot(turnLocal, run);
  const c: number =
    AutoMovieGeometrySolidVector.dot(turnLocal, turnLocal) -
    targetLength * targetLength;
  const disc: number = b * b - 4 * a * c;
  const t: number = disc >= 0 && (b < 0 || c < 0)
    ? (-b + Math.sqrt(disc)) / (2 * a)
    : NaN;
  if (!(t > 0 && Number.isFinite(t)))
    throw new Error(
      "upper arm " + targetLength + " mm cannot reach the shoulder turn's run",
    );
  return AutoMovieGeometrySolidVector.add(
    turnLocal,
    AutoMovieGeometrySolidVector.scale(run, t),
  );
}
