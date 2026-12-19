import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeStageWorm } from "./AutoMovieArchetypeStageWorm";

describe("AutoMovieArchetypeStageWorm", (): void => {
  test("shares the worm's weight among positive part masses under its scene id", (): void => {
    const worm = requireArchetypeFixture(AutoMovieArchetypeStageWorm.create({ id: "battery/worm" }, 1));
    const parts: [string, number][] = Object.entries(worm.masses);
    assert.ok(parts.length > 0);
    for (const [id, mass] of parts) assert.ok(mass > 0, `${id}: ${mass}`);
    const whole: number = parts.reduce((sum: number, [, mass]: [string, number]): number => sum + mass, 0);
    assert.ok(Math.abs(whole - worm.body.mass) <= 1e-12, `${whole} is not ${worm.body.mass}`);
    assert.equal(worm.id, "battery/worm");
  });
});
