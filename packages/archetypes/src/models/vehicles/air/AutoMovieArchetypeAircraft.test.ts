import assert from "node:assert/strict";
import { test } from "vitest";

import { AIR_INPUTS } from "../../../executable/cases/internal/AIR_INPUTS";
import { assertArchetypeDetail } from "../../../internal/test/archetypes/assertArchetypeDetail";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeAircraft } from "./AutoMovieArchetypeAircraft";

for (const [firewallAheadRatio, cowlHalfWidthRatio, seed] of [
  [0.18, 0.55, 9],
  [0.16, 0.68, 23],
] as const)
  test(`cowling runs from the firewall to the turning propeller (${firewallAheadRatio})`, () => {
    const params = { ...AIR_INPUTS.aircraft, firewallAheadRatio, cowlHalfWidthRatio } as const;
    const low = AutoMovieArchetypeAircraft.create({ ...params, detail: "low" }, seed);
    assert.deepEqual(low, AutoMovieArchetypeAircraft.create(params, seed));
    const high = AutoMovieArchetypeAircraft.create({ ...params, detail: "high" }, seed);
    assertArchetypeDetail(low, high, [{ propeller: [90], leftYoke: [-90] }, { propeller: [180], leftYoke: [90] }]);
    const { dimensions, parts } = prepareArchetype(high).model;
    const geometry = parts.find(({ id }) => id === "cowling")!.geometry;
    assert.ok(geometry.type === "mesh");
    const across = Array.from(geometry.mesh.positions).filter((_, i) => i % 3 === 0);
    const beam = dimensions.fuselageWidthRatio! * dimensions.span!;
    assert.ok(Math.abs(Math.max(...across) - Math.min(...across) - beam) <= 1e-12);
    const values = Array.from(geometry.mesh.positions).filter((_, i) => i % 3 === 2);
    const span: number = Math.max(...values) - Math.min(...values);
    assert.ok(Math.abs(span - ((dimensions.spinnerAheadRatio! - firewallAheadRatio) * dimensions.length! - dimensions.spinnerRadius!)) <= 1e-12);
  });
