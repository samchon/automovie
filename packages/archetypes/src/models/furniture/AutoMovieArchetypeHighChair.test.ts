import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeHighChair } from "./AutoMovieArchetypeHighChair";

for (const [tray, width, depth, height] of [
  [false, 0.25, 0.22, 0.54],
  [true, 0.29, 0.26, 0.58],
] as const)
  test(`the high chair ${tray ? "with" : "without"} a tray leaves the seat clear between its sides`, () => {
    const part = AutoMovieArchetypeHighChair.part({
      tray,
      mass: 7,
      seatWidth: width,
      seatDepth: depth,
      seatHeight: height,
      shell: 0.02,
      height: 0.9,
      sideHeight: 0.18,
    });
    assertPartDetail(part, {
      ports: tray ? ["seat", "top"] : ["seat"],
      label: `high-chair-${tray ? "tray" : "bare"}`,
    });
    const fixture = openPartFixture({ high: { part, detail: "high" } });
    try {
      const z = depth / 2;
      const rim = height + 0.18;
      assertNear(fixture.port("high", "seat").at[2], z, "front of seat");
      assert.equal(fixture.sites("high").includes("top"), tray);
      const appearance = requireArchetypeFixture(fixture.compiler.parts.appearance("high"));
      assert.ok(
        appearance.parts.filter(({ id }) => /leg/.test(id)).length >= 4,
        "expected 4 legs",
      );
      assert.equal(
        appearance.parts.some(({ id }) => /tray/.test(id)),
        tray,
      );
      if (tray) assertNear(fixture.port("high", "top").at[1], rim + 0.015, "tray lip");
    } finally {
      fixture.close();
    }
  });
