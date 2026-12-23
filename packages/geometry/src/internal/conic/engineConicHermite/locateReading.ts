import { powBinary64 } from "../../binary64/binary64Operations/powBinary64";

import { bracketedBisection } from "../../numeric-search/bracketedSearch/bracketedBisection";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { projective } from "../engineConicHermiteField/projective";
import type { Located } from "./Located";
import type { IAutoMovieConicHermiteField } from "../../../geometry/curve/IAutoMovieConicHermiteField";
import type { IAutoMovieConicHermite } from "../../../geometry/curve/IAutoMovieConicHermite";

const LN3: number = Math.log(3);
const LOG_RANGE: number = Math.log(Number.MAX_VALUE) -
  Math.log(Number.MIN_VALUE);

/**
 * Invert an angle on the patch, with its exact endpoint and residual policy.
 */
export function locateReading(
  patch: IAutoMovieConicHermite.IPatch,
  angle: number,
): Located | null {
  if (angle < 0 || angle > patch.angle) return null;

  const w0: number = Math.log(patch.weights[0]!);
  const w1: number = Math.log(patch.weights[1]!);
  const w2: number = Math.log(patch.weights[2]!);
  const w3: number = Math.log(patch.weights[3]!);

  if (angle === 0 || angle === patch.angle) {
    const position: "first" | "last" = angle === 0 ? "first" : "last";
    const reading: IAutoMovieConicHermiteField.IProjective<number> =
      projective(NUMBER, patch, [w0, w1, w2, w3], null, position);
    return { reading, clock: null, position };
  }
  const maxAbsWeightLog: number = Math.max(
    Math.abs(w0),
    Math.abs(w1),
    Math.abs(w2),
    Math.abs(w3),
  );
  const span: number = LOG_RANGE + maxAbsWeightLog;
  const p0x: number = patch.points[0]![0];
  const p0y: number = patch.points[0]![1];
  const p1x: number = patch.points[1]![0];
  const p1y: number = patch.points[1]![1];
  const p2x: number = patch.points[2]![0];
  const p2y: number = patch.points[2]![1];
  const p3x: number = patch.points[3]![0];
  const p3y: number = patch.points[3]![1];
  const extent: number = patch.extent;
  const deficit: number = patch.deficit;
  const height: number = patch.height;

  /** Evaluate `Math.atan2(y, x)` matching `projective(NUMBER, ...)` bitwise with zero heap allocations. */
  function angleAt(clock: number): number {
    const r0: number = w0 + 0;
    const r1: number = w1 + (LN3 + clock);
    const r2: number = w2 + (LN3 + 2 * clock);
    const r3: number = w3 + 3 * clock;
    const maximum: number = Math.max(r0, r1, r2, r3);
    const baseX: number =
      r0 === maximum ? p0x : r1 === maximum ? p1x : r2 === maximum ? p2x : p3x;
    const baseY: number =
      r0 === maximum ? p0y : r1 === maximum ? p1y : r2 === maximum ? p2y : p3y;
    const normSum: number =
      Math.exp(r0 - maximum) +
      Math.exp(r1 - maximum) +
      Math.exp(r2 - maximum) +
      Math.exp(r3 - maximum);
    const normalizer: number = maximum + Math.log(normSum);
    const pr0: number = Math.exp(r0 - normalizer);
    const pr1: number = Math.exp(r1 - normalizer);
    const pr2: number = Math.exp(r2 - normalizer);
    const pr3: number = Math.exp(r3 - normalizer);
    let x: number = baseX;
    let y: number = baseY;
    x = x + pr0 * (p0x - baseX);
    y = y + pr0 * (p0y - baseY);
    x = x + pr1 * (p1x - baseX);
    y = y + pr1 * (p1y - baseY);
    x = x + pr2 * (p2x - baseX);
    y = y + pr2 * (p2y - baseY);
    x = x + pr3 * (p3x - baseX);
    y = y + pr3 * (p3y - baseY);
    return Math.atan2(height * y, extent - deficit * x);
  }

  if (angleAt(-span) > angle || angle > angleAt(span)) return null;
  const clock: number = bracketedBisection(
    (middle: number): boolean => angleAt(middle) < angle,
    -span,
    span,
    span * powBinary64(2, -62.5),
    "middle",
  );
  const reading: IAutoMovieConicHermiteField.IProjective<number> = projective(
    NUMBER,
    patch,
    [w0, w1, w2, w3],
    clock,
  );
  const residual: number = Math.abs(
    Math.atan2(reading.point[1], reading.point[0]) - angle,
  );
  const floor: number =
    128 *
      Number.EPSILON *
      (1 +
      Math.abs(clock) +
      maxAbsWeightLog) *
      patch.angle;
  if (residual > floor) return null;

  return { reading, clock, position: "interior" };
}
