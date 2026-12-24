import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";

/** Requires that the compiler refuses a declaration and states a reason. */
export function refusedReason(
  declaration: IAutoMovieModelDeclaration,
  reason: string,
): void {
  const built = compiler.model.compile(declaration);
  assert.ok(!built.success, `admitted, not refused as: ${reason}`);
  assert.ok(
    built.errors.some((error) => error.reason.includes(reason)),
    `${reason}: ${built.errors.map((error) => error.reason).join("; ")}`,
  );
}
