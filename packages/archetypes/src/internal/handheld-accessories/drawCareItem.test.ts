import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { CARE_INPUTS } from "../../executable/cases/internal/CARE_INPUTS";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeComb } from "../../templates/props/AutoMovieArchetypeComb";
import { AutoMovieArchetypeLipstick } from "../../templates/props/AutoMovieArchetypeLipstick";
import { AutoMovieArchetypeSqueezeTube } from "../../templates/props/AutoMovieArchetypeSqueezeTube";
import { AutoMovieArchetypeToothbrush } from "../../templates/props/AutoMovieArchetypeToothbrush";
import { AutoMovieArchetypeTissue } from "../../templates/props/household/AutoMovieArchetypeTissue";
import { AutoMovieArchetypeShavingRazor } from "../../templates/props/tool/AutoMovieArchetypeShavingRazor";
import { readPartProducts } from "../test/part-changes/readPartProducts";

const MADE = {
  tissue: (overrides: Readonly<Record<string, unknown>>): IAutoMoviePartAssembly => {
    const { kind: _kind, mass: kg, ...rest } = CARE_INPUTS.tissue;
    return AutoMovieArchetypeTissue.part({ ...rest, kg, ...overrides });
  },
  comb: (overrides: Readonly<Record<string, unknown>>): IAutoMoviePartAssembly => {
    const { kind: _kind, mass: kg, ...rest } = CARE_INPUTS.comb;
    return AutoMovieArchetypeComb.part({ ...rest, kg, ...overrides });
  },
  toothbrush: (overrides: Readonly<Record<string, unknown>>): IAutoMoviePartAssembly => {
    const { kind: _kind, mass: kg, ...rest } = CARE_INPUTS.toothbrush;
    return AutoMovieArchetypeToothbrush.part({ ...rest, kg, ...overrides });
  },
  tube: (overrides: Readonly<Record<string, unknown>>): IAutoMoviePartAssembly => {
    const { kind: _kind, mass: kg, ...rest } = CARE_INPUTS.tube;
    return AutoMovieArchetypeSqueezeTube.part({ ...rest, kg, ...overrides });
  },
  razor: (overrides: Readonly<Record<string, unknown>>): IAutoMoviePartAssembly => {
    const { kind: _kind, ...rest } = CARE_INPUTS.razor;
    return AutoMovieArchetypeShavingRazor.part({ ...rest, ...overrides });
  },
  lipstick: (overrides: Readonly<Record<string, unknown>>): IAutoMoviePartAssembly => {
    const { kind: _kind, mass: kg, ...rest } = CARE_INPUTS.lipstick;
    return AutoMovieArchetypeLipstick.part({ ...rest, kg, ...overrides });
  },
} as const;

/** The part with one of its stated sizes replaced reports that size. */
function reports(
  compiler: AutoMovieCompiler,
  kind: keyof typeof MADE,
  field: string,
  value: number | undefined,
): void {
  const key = field === "mass" ? "kg" : field;
  const product = readPartProducts(
    compiler,
    AutoMovieArchetypePart.use(MADE[kind]({ [key]: value }), { seed: 1 }),
  );
  assert.ok(
    product.errors.some(({ path }) => path.endsWith(field) || path.endsWith(key)),
    `${kind}.${field}: ${JSON.stringify(product.errors)}`,
  );
}

test("reports each missing or nonpositive measured span independently", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const kind of Object.keys(MADE) as (keyof typeof MADE)[])
      for (const field of Object.keys(CARE_INPUTS[kind]))
        if (field !== "kind") for (const value of [undefined, 0]) reports(compiler, kind, field, value);
  } finally {
    compiler.close();
  }
});

test("reports a lipstick case of a negative size", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const field of ["width", "caseLength"]) reports(compiler, "lipstick", field, -0.02);
  } finally {
    compiler.close();
  }
});
