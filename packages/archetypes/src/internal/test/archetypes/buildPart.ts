import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelPublication, IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { requireArchetypeFixture } from "./requireArchetypeFixture";

/**
 * Compile a part that stays drawn: its pieces and sites by name, its mass, and each finding by the
 * last name of its path and its value.
 */
export function buildPart(
  compiler: AutoMovieCompiler,
  part: IAutoMoviePartAssembly,
): {
  readonly model: IAutoMovieModelPublication["model"];
  readonly parts: readonly string[];
  readonly sites: readonly string[];
  readonly mass: number;
  readonly told: readonly (readonly [string | undefined, unknown])[];
} {
  requireArchetypeFixture(
    compiler.parts.replace([AutoMovieArchetypePart.model("thing", AutoMovieArchetypePart.use(part))]),
  );
  const result = compiler.model.compile({ target: "part-model", id: "thing" });
  assert.ok(result.value, "the thing stays drawn");
  const { model } = result.value;
  return {
    model,
    // A piece that is no single convex solid has one part for each, numbered behind its name.
    parts: [...new Set(model.parts.map(({ id }) => id.replace(/\["(.+)",\d+\]$/, "$1")))],
    sites: model.affordances.map(({ id }) => id).sort(),
    mass: model.properties!.mass,
    told: (result.success ? [] : result.errors).map(({ path, value }) => [
      path.split(".").at(-1),
      value,
    ]),
  };
}
