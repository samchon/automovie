import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";

/** The compiler refuses a declaration, and one of its reasons matches. */
export function assertArchetypeRefused<Id extends string, Dimension extends string>(
  declaration: IAutoMovieModelDeclaration<Id, Dimension>,
  reason: RegExp,
): void {
  const refused = archetypeFamilyCompiler.model.compile(declaration);
  assert.ok(!refused.success, `accepted against ${reason}`);
  assert.ok(
    refused.errors.some((error) => reason.test(error.reason)),
    `${reason} is not among: ${refused.errors.map((error) => error.reason).join(" | ")}`,
  );
}
