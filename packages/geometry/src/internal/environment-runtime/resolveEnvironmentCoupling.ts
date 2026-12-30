import type {
  IAutoMovieEnvironmentCoupling,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieRigCouplingSum,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";

/**
 * Validate and lower any declarative `IWindow` profiles in an authored
 * environment coupling into explicit numeric `rows`, preserving direct tables
 * and explicit numeric rows unchanged.
 *
 * Rejects non-object or empty tables, dual definitions (`rows` together with
 * `halfWidth`/`plateau`), `repeats` on a window, non-positive or non-finite
 * `halfWidth`, `plateau` outside `(0, 1)`, and windows whose scaled plateau
 * boundary collapses onto `0` or `halfWidth` in binary64.
 */
export function resolveEnvironmentCoupling(
  coupling: IAutoMovieEnvironmentCoupling,
): IAutoMovieResult<
  IAutoMovieEnvironmentCoupling.IResolved,
  IAutoMovieGeometryError,
  null
> {
  if (coupling.type === "table") {
    return { success: true, value: coupling };
  }
  const errors: IAutoMovieGeometryError[] = [];
  let changed: boolean = false;
  const resolvedTerms: IAutoMovieRigCouplingSum.ITerm<IAutoMovieEnvironmentCoupling.IJoint>[] =
    new Array(coupling.terms.length);

  for (let i: number = 0; i < coupling.terms.length; ++i) {
    const term: IAutoMovieEnvironmentCoupling.ITerm = coupling.terms[i]!;
    if (
      term.count === true &&
      !(Number.isSafeInteger(term.factor) && term.factor > 0)
    ) {
      errors.push(
        refuseGeometry(
          "construction",
          "A counted coupling factor must be a positive safe integer.",
          { path: `$input.terms[${i}].factor`, value: term.factor },
        ).errors[0]!,
      );
    }
    const table = term.table;
    if (table === undefined) {
      resolvedTerms[i] = term as IAutoMovieRigCouplingSum.ITerm<IAutoMovieEnvironmentCoupling.IJoint>;
      continue;
    }
    if (table === null || typeof table !== "object") {
      errors.push(
        refuseGeometry(
          "construction",
          "A coupling term table must declare explicit rows or a window.",
          { path: `$input.terms[${i}].table`, value: table },
        ).errors[0]!,
      );
      continue;
    }
    const hasRows: boolean = table.rows !== undefined;
    const hasWindow: boolean =
      table.halfWidth !== undefined || table.plateau !== undefined;
    if (hasRows && hasWindow) {
      errors.push(
        refuseGeometry(
          "construction",
          "A coupling term table cannot state both explicit rows and a window.",
          { path: `$input.terms[${i}].table`, value: table },
        ).errors[0]!,
      );
      continue;
    }
    if (!hasRows && !hasWindow) {
      errors.push(
        refuseGeometry(
          "construction",
          "A coupling term table must declare either explicit rows or a window.",
          { path: `$input.terms[${i}].table`, value: table },
        ).errors[0]!,
      );
      continue;
    }
    if (hasWindow) {
      let validWindow: boolean = true;
      if (table.repeats !== undefined) {
        errors.push(
          refuseGeometry(
            "construction",
            "A coupling window cannot declare repeats.",
            { path: `$input.terms[${i}].table.repeats`, value: table.repeats },
          ).errors[0]!,
        );
        validWindow = false;
      }
      const halfWidth: number = table.halfWidth as number;
      const plateau: number = table.plateau as number;
      if (!(halfWidth > 0 && halfWidth < Infinity)) {
        errors.push(
          refuseGeometry(
            "construction",
            "Expected a positive finite coupling window halfWidth.",
            { path: `$input.terms[${i}].table.halfWidth`, value: halfWidth },
          ).errors[0]!,
        );
        validWindow = false;
      }
      if (!(plateau > 0 && plateau < 1)) {
        errors.push(
          refuseGeometry(
            "construction",
            "Expected a coupling window plateau strictly between 0 and 1.",
            { path: `$input.terms[${i}].table.plateau`, value: plateau },
          ).errors[0]!,
        );
        validWindow = false;
      }
      if (!validWindow) continue;
      const inner: number = halfWidth * plateau;
      if (!(inner > 0 && inner < halfWidth)) {
        errors.push(
          refuseGeometry(
            "construction",
            "Coupling window inner plateau collapsed onto zero or halfWidth in binary64.",
            { path: `$input.terms[${i}].table.plateau`, value: plateau },
          ).errors[0]!,
        );
        continue;
      }
      changed = true;
      resolvedTerms[i] = {
        ...term,
        table: {
          rows: [
            { at: -halfWidth, value: 0 },
            { at: -inner, value: 1 },
            { at: inner, value: 1 },
            { at: halfWidth, value: 0 },
          ],
        },
      };
      continue;
    }
    resolvedTerms[i] = term as IAutoMovieRigCouplingSum.ITerm<IAutoMovieEnvironmentCoupling.IJoint>;
  }

  if (errors.length > 0) {
    return { success: false, value: null, errors };
  }
  if (!changed) {
    return {
      success: true,
      value: coupling as IAutoMovieEnvironmentCoupling.IResolved,
    };
  }
  return {
    success: true,
    value: {
      ...coupling,
      terms: resolvedTerms,
    },
  };
}
