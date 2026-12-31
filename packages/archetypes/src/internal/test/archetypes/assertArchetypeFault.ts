import type { IAutoMovieModelDeclaration, IAutoMoviePartModel } from "@automovie/interface";
import assert from "node:assert/strict";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

/**
 * The compiler draws a declaration whose statements do not fit together, and one
 * of the faults it names has the reason.
 */
export function assertArchetypeFault<Id extends string, Dimension extends string>(
  declaration: IAutoMovieModelDeclaration<Id, Dimension> | IAutoMoviePartModel,
  reason: RegExp | string,
): void {
  const faults = requireDrawnFaults(
    archetypeFamilyCompiler.model.compile(declaration),
  );
  assert.ok(
    faults.some((fault) =>
      typeof reason === "string"
        ? fault.reason.includes(reason)
        : reason.test(fault.reason),
    ),
    `${reason} is not among: ${faults.map((fault) => fault.reason).join(" | ")}`,
  );
}
