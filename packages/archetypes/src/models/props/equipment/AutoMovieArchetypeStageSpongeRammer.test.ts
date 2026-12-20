import { LONG_TOOL_INPUTS } from "../../../executable/cases/internal/LONG_TOOL_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeStageSpongeRammer } from "./AutoMovieArchetypeStageSpongeRammer";

describe("AutoMovieArchetypeStageSpongeRammer", (): void => {
  test("shares the sponge and rammer's weight among positive part masses under its scene id", (): void => {
    const rammer = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeStageSpongeRammer.create({ ...LONG_TOOL_INPUTS.spongeRammer, id: "battery/rammer" }, 1))).model;
    const parts: [string, number][] = Object.entries(rammer.masses);
    assert.ok(parts.length > 0);
    for (const [id, mass] of parts) assert.ok(mass > 0, `${id}: ${mass}`);
    const whole: number = parts.reduce((sum: number, [, mass]: [string, number]): number => sum + mass, 0);
    assert.ok(Math.abs(whole - rammer.properties!.mass) <= 1e-12, `${whole} is not ${rammer.properties!.mass}`);
    assert.equal(rammer.id, "battery/rammer");
  });
});
