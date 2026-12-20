import { LONG_TOOL_INPUTS } from "../../../executable/cases/internal/LONG_TOOL_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeStageWorm } from "./AutoMovieArchetypeStageWorm";

describe("AutoMovieArchetypeStageWorm", (): void => {
  test("shares the worm's weight among positive part masses under its scene id", (): void => {
    const worm = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeStageWorm.create({ ...LONG_TOOL_INPUTS.worm, id: "battery/worm" }, 1))).model;
    const parts: [string, number][] = Object.entries(worm.masses);
    assert.ok(parts.length > 0);
    for (const [id, mass] of parts) assert.ok(mass > 0, `${id}: ${mass}`);
    const whole: number = parts.reduce((sum: number, [, mass]: [string, number]): number => sum + mass, 0);
    assert.ok(Math.abs(whole - worm.properties!.mass) <= 1e-12, `${whole} is not ${worm.properties!.mass}`);
    assert.equal(worm.id, "battery/worm");
  });
});
