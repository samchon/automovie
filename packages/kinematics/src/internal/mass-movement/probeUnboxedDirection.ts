import { AutoMovieGeometrySparseQuadratic as Quadratic } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBearingQuestion } from "./IBearingQuestion";
import type { IBoundedSystem } from "./IBoundedSystem";
import type { IMassCscPlan } from "./IMassCscPlan";
import { buildBoundedSystem } from "./buildBoundedSystem";
import { prepareMassCsc } from "./prepareMassCsc";

/**
 * Probe a list of level directions WITHOUT artificial `±OPEN` box bounds (`farthest = Infinity`)
 * to certify whether each clipped box side is genuinely unbounded (`quadraticStatus === "unbounded"`)
 * or actually has a finite extreme point beyond the initial box.
 *
 * Returns one verdict per direction:
 * - `{ type: "finite", x, z }`: finite optimal place relative to `about`.
 * - `{ type: "unbounded" }`: certified dual-infeasible (open ray to infinity in this direction).
 * - `{ type: "stalled" }`: neither finite nor proven unbounded; caller must decline.
 */
export function probeUnboxedDirection(
  question: Pick<IBearingQuestion, "contacts" | "force" | "twist">,
  about: Vector,
  length: number,
  directions: readonly (readonly [x: number, z: number])[],
): readonly (
  | { readonly type: "finite"; readonly x: number; readonly z: number }
  | { readonly type: "unbounded" }
  | { readonly type: "stalled" }
)[] {
  if (directions.length === 0) return [];
  const system: IBoundedSystem | null = buildBoundedSystem(
    question,
    about,
    length,
    Infinity,
  );
  if (system === null) return directions.map(() => ({ type: "stalled" }));
  const count: number = system.columns;
  const start: number[] = new Array<number>(count + 1);
  const index: number[] = new Array<number>(count);
  const value: number[] = new Array<number>(count).fill(0);
  for (let col: number = 0; col < count; ++col) {
    start[col] = col;
    index[col] = col;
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
  const prepared: Quadratic.IPrepared = Quadratic.prepare({
    hessian,
    constraints: csc.matrix,
  });
  const linear: number[] = new Array<number>(count).fill(0);
  const { units, lower, upper } = system;

  return directions.map(([dx, dz]) => {
    linear[0] = -dx;
    linear[1] = -dz;
    const result: Quadratic.IResult = prepared.solve({
      hessian,
      linear,
      constraints: csc.matrix,
      lower,
      upper,
    });
    if (!result.success) {
      const unbounded: boolean = result.errors.some(
        ({ quadraticStatus }) => quadraticStatus === "unbounded",
      );
      return unbounded ? { type: "unbounded" } : { type: "stalled" };
    }
    const raw: readonly number[] = result.value.x;
    const xPos: number = raw[0]! * units[0]!;
    const zPos: number = raw[1]! * units[1]!;
    if (!(Math.abs(xPos) < Infinity) || !(Math.abs(zPos) < Infinity))
      return { type: "stalled" };
    return { type: "finite", x: xPos, z: zPos };
  });
}
