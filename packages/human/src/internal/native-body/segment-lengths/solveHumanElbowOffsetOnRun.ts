import { AutoMovieEngineSolidVector } from "@automovie/engine";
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
 * - Selecting the positive-direction root `t = (-b + sqrt(b^2 - 4 a c)) / (2 a)`
 *   preserves the arm path's shoulder-turn heading `E - T` (keeping the
 *   armscye caliper frame unrotated) while matching the glenohumeral-to-elbow
 *   bone length `||P|| = L` exactly.
 * - Refuses non-positive `targetLength`, degenerate `E === T`, or unreachable
 *   `L` where the discriminant `b^2 - 4 a c < 0` (i.e. `L` shorter than the
 *   perpendicular distance from the glenohumeral centre to the run line).
 */
export function solveHumanElbowOffsetOnRun(
  referenceOffset: AutoMovieVector3Tuple,
  turnLocal: AutoMovieVector3Tuple,
  targetLength: number,
): AutoMovieVector3Tuple {
  if (!(targetLength > 0))
    throw new Error("upper arm length must be positive");
  const run: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
    referenceOffset,
    turnLocal,
  );
  const a: number = AutoMovieEngineSolidVector.dot(run, run);
  if (a === 0)
    throw new Error("elbow offset coincides with shoulder turn datum");
  const b: number = 2 * AutoMovieEngineSolidVector.dot(turnLocal, run);
  const c: number =
    AutoMovieEngineSolidVector.dot(turnLocal, turnLocal) -
    targetLength * targetLength;
  const disc: number = b * b - 4 * a * c;
  if (disc < 0)
    throw new Error(
      "upper arm " + targetLength + " mm cannot reach the shoulder turn's run",
    );
  return AutoMovieEngineSolidVector.add(
    turnLocal,
    AutoMovieEngineSolidVector.scale(run, (-b + Math.sqrt(disc)) / (2 * a)),
  );
}
