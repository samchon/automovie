import { AutoMovieGeometrySparseQuadratic as Quadratic } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBearingQuestion } from "./IBearingQuestion";
import type { IBoundedSystem } from "./IBoundedSystem";
import type { IMassCscPlan } from "./IMassCscPlan";
import { buildBoundedSystem } from "./buildBoundedSystem";
import { prepareMassCsc } from "./prepareMassCsc";

/**
 * Solve an unboxed minimum-norm free-place QP (`farthest = Infinity`) to certify whether the
 * bounded support region is genuinely empty over all of `R^2` or merely lies outside an
 * artificial bounding box around `about`.
 */
export function findBoundedFeasiblePlace(
  question: Pick<IBearingQuestion, "contacts" | "force" | "twist">,
  about: Vector,
  length: number,
):
  | { readonly type: "found"; readonly x: number; readonly z: number }
  | { readonly type: "empty" }
  | { readonly type: "stalled" } {
  const system: IBoundedSystem | null = buildBoundedSystem(
    question,
    about,
    length,
    Infinity,
  );
  if (system === null) return { type: "stalled" };
  const count: number = system.columns;
  const start: number[] = new Array<number>(count + 1);
  const index: number[] = new Array<number>(count);
  const value: number[] = new Array<number>(count);
  for (let col: number = 0; col < count; ++col) {
    start[col] = col;
    index[col] = col;
    value[col] = col < 2 ? 1 : 0;
  }
  start[count] = count;
  const hessian: Quadratic.IMatrix = {
    rows: count,
    columns: count,
    start,
    index,
    value,
  };
  const csc: IMassCscPlan = prepareMassCsc(
    system.rows,
    count,
    system.entryRows,
    system.entryCols,
    system.entryVals,
    system.entryCount,
  );
  const linear: number[] = new Array<number>(count).fill(0);
  const result: Quadratic.IResult = Quadratic.prepare({
    hessian,
    constraints: csc.matrix,
  }).solve({
    hessian,
    linear,
    constraints: csc.matrix,
    lower: system.lower,
    upper: system.upper,
  });
  if (!result.success) {
    const empty: boolean = result.errors.some(
      ({ quadraticStatus }) => quadraticStatus === "infeasible",
    );
    return empty ? { type: "empty" } : { type: "stalled" };
  }
  const px: number = result.value.x[0]! * length;
  const pz: number = result.value.x[1]! * length;
  if (!(Math.abs(px) < Infinity) || !(Math.abs(pz) < Infinity))
    return { type: "stalled" };
  return { type: "found", x: px, z: pz };
}
