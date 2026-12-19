import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeStageSpongeRammer } from "./AutoMovieArchetypeStageSpongeRammer";

describe("AutoMovieArchetypeStageSpongeRammer", (): void => {
  test("shares the sponge and rammer's weight among positive part masses under its scene id", (): void => {
    const rammer = requireArchetypeFixture(AutoMovieArchetypeStageSpongeRammer.create({ id: "battery/rammer" }, 1));
    const parts: [string, number][] = Object.entries(rammer.masses);
    assert.ok(parts.length > 0);
    for (const [id, mass] of parts) assert.ok(mass > 0, `${id}: ${mass}`);
    const whole: number = parts.reduce((sum: number, [, mass]: [string, number]): number => sum + mass, 0);
    assert.ok(Math.abs(whole - rammer.body.mass) <= 1e-12, `${whole} is not ${rammer.body.mass}`);
    assert.equal(rammer.id, "battery/rammer");
  });
});
