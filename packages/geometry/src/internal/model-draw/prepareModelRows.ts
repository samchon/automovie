import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import { compareCodeUnits } from "../text-order/compareCodeUnits";
import type { IModelMeasure } from "./IModelMeasure";
import type { IModelRow } from "./IModelRow";
import { admittedCount } from "./admittedCount";
import { modelArithmetic } from "./modelArithmetic";
import { operandError } from "./operandError";

/**
 * Keep the declaration index of each row for findings. Only admitted rows
 * with readable coefficients and bounds can consume dimensions.
 *
 * A shared constant has one value across the draw. A failed expression
 * still reports at every offending term or bound during binding.
 */
export function prepareModelRows(
  { constraints, family }: Pick<IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDraw>, "constraints" | "family">,
  tell?: (path: (string | number)[], reason: string, fix: string) => void,
): readonly (IModelRow | null)[] {
  let constants: Map<object, IModelMeasure> | undefined;
  return constraints?.map(numeric) ?? [];

  function numeric(row: IAutoMovieCompilerQueryContext.IData<IAutoMovieModelConstraint>, index: number): IModelRow | null {
    if (row.requires && !row.requires.every(admittedCount)) return null;
    const terms: Record<string, number | undefined> = Object.create(null);
    const entries: [string, number][] = [];
    let coeffErrors: Record<string, number> | undefined;
    let read: boolean = true;
    for (const [name, term] of Object.entries(row.terms).sort(([a], [b]) => compareCodeUnits(a, b)))
      try {
        let value: number | undefined;
        if (typeof term === "object") {
          const measured: IModelMeasure = modelArithmetic(term, (): never => {
            throw new RangeError("A coefficient reads no dimension");
          }, undefined, constants ??= new Map());
          value = measured.value;
          if (measured.error !== undefined && measured.error > 0 && measured.error < Infinity) {
            (coeffErrors ??= Object.create(null))[name] = measured.error;
          }
        } else {
          value = term;
        }
        terms[name] = value;
        if (value) entries.push([name, value]);
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        tell?.(
          ["constraints", index, "terms", name],
          error.message,
          `Correct the coefficient of ${name} in ${family}.`,
        );
        read = false;
      }
    const bounds: { minimum?: number; maximum?: number; minimumError?: number; maximumError?: number } = {};
    for (const side of ["minimum", "maximum"] as const) {
      const bound = row[side];
      if (bound === undefined) continue;
      try {
        const measured: IModelMeasure = modelArithmetic(bound, (): never => {
          throw new RangeError("A constant bound reads no dimension");
        }, undefined, constants ??= new Map());
        bounds[side] = measured.value;
        // A bound stated as a number is a decimal, and rounds as one inside a formula does.
        const moved: number = operandError(measured);
        if (moved > 0 && moved < Infinity)
          bounds[side === "minimum" ? "minimumError" : "maximumError"] = moved;
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        tell?.(["constraints", index, side], error.message, `Correct the ${side} of the constraint in ${family}.`);
        read = false;
      }
    }
    return read ? {
      reason: row.reason, ...(row.open && { open: row.open }), ...bounds, terms, entries,
      ...(coeffErrors && { coeffErrors }),
    } : null;
  }
}
