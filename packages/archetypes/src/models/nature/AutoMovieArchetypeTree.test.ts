import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeTree as Tree } from "./AutoMovieArchetypeTree";

test("places trunk, crown and branch contacts at stated heights and dbh", () => {
  for (const dbh of [0.6, 1]) {
    const radius: number = dbh / 2;
    const tree = Tree.part({
      kind: "whiteOak",
      height: 24,
      dbh,
      crownBase: 0.5,
      moisture: 0.7,
      branches: 2,
      branchHeight: 2,
      branchGap: 0.75,
      branchLength: 2,
      branchDiameter: 0.14,
      divergence: 137.5,
      seatOut: 0.45,
    });
    const fixture = openPartFixture({ tree });
    try {
      const trunkSite = fixture.port("tree", "trunk").at;
      assert.ok(Math.abs(trunkSite[1] - Tree.BREAST_HEIGHT) <= 1e-9, "breast height");
      assert.ok(Math.abs(trunkSite[2] - radius) <= 1e-9, "dbh radius");
      const crownTop = fixture.port("tree", "crownTop").at;
      assert.ok(Math.abs(crownTop[1] - 24) <= 1e-9, "height");
      for (const k of [0, 1] as const) {
        const branch = fixture.port("tree", `branch${k}`).at;
        assert.ok(Math.abs(branch[1] - (2 + k * 0.75)) <= 1e-9, `branch${k} height`);
        const seat = fixture.port("tree", `seat${k}`).at;
        assert.ok(Math.abs(seat[1] - branch[1] - 0.07) <= 1e-9, `seat${k} over branch`);
        assert.ok(
          Math.abs(Math.hypot(seat[0], seat[2]) - radius - 0.45) <= 1e-9,
          `seat${k} radius`,
        );
      }
    } finally {
      fixture.close();
    }
    assertPartDualDetail({ tree });
  }
});

for (const kind of Tree.KINDS)
  test(`${kind} keeps physical invariants and branch droop under high-detail bole`, () => {
    const tree = Tree.part({
      kind,
      height: 24,
      dbh: 1,
      crownBase: 0.5,
      moisture: 0.7,
      branches: 2,
      branchHeight: 2,
      branchGap: 0.75,
      branchLength: 2,
      branchDiameter: 0.14,
      divergence: 137.5,
      seatOut: 0.45,
    });
    assertPartDualDetail({ tree });
    assertPartDetail(tree, {
      ports: ["branch0Tip", "seat0", "trunk"],
      state: { branch0Bend: 10 },
      label: kind,
    });
  });
