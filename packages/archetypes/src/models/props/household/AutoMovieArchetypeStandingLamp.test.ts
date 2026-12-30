import assert from "node:assert/strict";
import { test } from "vitest";

import { assertArchetypeDetail } from "../../../internal/test/archetypes/assertArchetypeDetail";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeStandingLamp } from "./AutoMovieArchetypeStandingLamp";

test.each([["tableLamp", 0.81], ["floorLamp", 3.55]] as const)(
  "high detail seats the stem of a %s on a turned base", (kind, mass) => {
    const params = { kind, mass };
    const high = AutoMovieArchetypeStandingLamp.create({ ...params, detail: "high" }, 41);
    assertArchetypeDetail(AutoMovieArchetypeStandingLamp.create(params, 41), high);
    const { model } = prepareArchetype(high);
    const base = model.parts.find(({ id }) => id === "base")!;
    assert.ok(base.geometry.type === "mesh");
    const p = base.geometry.mesh.positions;
    let foot = 0;
    let collar = 0;
    for (let i = 0; i < p.length; i += 3) {
      const y = p[i + 1]! + base.transform!.translation.y;
      if (Math.abs(y) <= 1e-12) foot = Math.max(foot, p[i]!);
      if (Math.abs(y - model.dimensions.plate!) <= 1e-12) collar = Math.max(collar, p[i]!);
    }
    assert.ok(Math.abs(2 * foot - model.dimensions.base!) <= 1e-12);
    assert.ok(2 * collar > model.dimensions.post! && collar < foot);
  },
);
