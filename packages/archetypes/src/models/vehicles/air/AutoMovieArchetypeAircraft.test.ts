import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeAircraft } from "./AutoMovieArchetypeAircraft";

for (const [firewallAheadRatio, cowlHalfWidthRatio] of [
  [0.18, 0.55],
  [0.16, 0.68],
] as const)
  test(`cowling runs from the firewall to the turning propeller (${firewallAheadRatio})`, (): void => {
    const part = AutoMovieArchetypeAircraft.part({
      form: { firewallAheadRatio, cowlHalfWidthRatio },
    });
    assertPartDetail(part, {
      ports: ["base", "leftSeat", "leftYokeLeftGrip", "propellerTip"],
      state: { propeller: 90, leftYoke: -90 },
      label: `aircraft-${firewallAheadRatio}`,
    });
    assertPartDetail(part, {
      ports: ["base", "leftSeat", "leftYokeLeftGrip", "propellerTip"],
      state: { propeller: 180, leftYoke: 90 },
      label: `aircraft-${firewallAheadRatio}-180`,
    });
    const fixture = openPartFixture({ high: { part, detail: "high" } });
    try {
      const appearance = requireArchetypeFixture(fixture.compiler.parts.appearance("high"));
      const cowling = appearance.parts.find(({ id }) => /(^|[:\-])cowling$/.test(id));
      assert.ok(cowling !== undefined, "expected cowling part");
      assert.equal(cowling.geometry.type, "mesh");
      const positions = cowling.geometry.mesh.positions;
      const xs: number[] = [];
      const zs: number[] = [];
      for (let i = 0; i < positions.length; i += 3) {
        xs.push(positions[i]!);
        zs.push(positions[i + 2]!);
      }
      assert.ok(Math.max(...xs) - Math.min(...xs) > 0.5);
      assert.ok(Math.max(...zs) - Math.min(...zs) > 0.5);
    } finally {
      fixture.close();
    }
  });
