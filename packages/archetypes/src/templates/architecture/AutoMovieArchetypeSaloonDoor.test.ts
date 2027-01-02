import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeSaloonDoor } from "./AutoMovieArchetypeSaloonDoor";

test("saloon doors declare hinged left and right leaves with controls and push sites", () => {
  const part = AutoMovieArchetypeSaloonDoor.part({
    size: "32in",
    gap: 0.4,
    mass: 10,
    build: { spring: { stiffness: 12, damping: 2.5, friction: 0.02 } },
  });
  for (const name of ["leftLeaf", "rightLeaf"] as const) {
    assert.ok(part.controls?.[name], name);
  }
  for (const site of ["leftPush", "rightPush", "passage"] as const) {
    assert.ok(part.sites?.[site], site);
  }
});

test("swings both saloon leaves to either stop and preserves push geometry across sizes", () => {
  const inch = AutoMovieArchetypeUnits.INCH;
  const spring = { stiffness: 11, damping: 2.5, friction: 0.15 };
  for (const [size, inches] of [
    ["30in", 30],
    ["32in", 32],
    ["36in", 36],
  ] as const) {
    const params = {
      size,
      mass: 12,
      gap: 0.4,
      build: { swing: 80, jamb: 0.012, meeting: 0.018, spring },
    };
    const part = AutoMovieArchetypeSaloonDoor.part(params);
    assertPartDetail(part, {
      label: `saloonDoor-${size}`,
      ports: ["leftPush", "rightPush", "passage"],
      state: { leftLeaf: 40, rightLeaf: -40 },
    });
    const fixture = openPartFixture({ doors: part });
    try {
      const rig = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "doors" },
          { type: "statedRig" },
        ),
      );
      const outer = (inches * inch) / 2 - 0.012;
      const width = outer - 0.009;
      const half = 0.375 * inch;
      const arm = width / 2 - half;
      for (const [side, sign] of [
        ["left", 1],
        ["right", -1],
      ] as const) {
        const leaf = `${side}Leaf` as const;
        const push = `${side}Push` as const;
        assertNear(fixture.port("doors", push).at[0], sign * (outer - width / 2), "closed leaf centre");
        const row = rig?.coordinates?.find(({ coordinate }) => coordinate.of.endsWith(leaf));
        assert.ok(row);
        assert.equal(row.stiffness, spring.stiffness);
        assert.equal(row.damping, spring.damping);
        assert.equal(row.friction, spring.friction);
        for (const angle of [-80, 80]) {
          const at = fixture.port("doors", push, { [leaf]: angle }).at;
          const radians = (Math.PI * angle) / 180;
          assertNear(at[0], sign * (outer - half - arm * Math.cos(radians) + half * Math.sin(radians)), "push x");
          assertNear(at[2], arm * Math.sin(radians) + half * Math.cos(radians), "push z");
          assertNear(at[1], 0.4 + 20 * inch, "push height");
        }
      }
    } finally {
      fixture.close();
    }
  }
});

test("refuses an opening too narrow for the jamb and meeting clearances", () => {
  refusePart(
    AutoMovieArchetypeSaloonDoor.part({
      opening: 0.02,
      gap: 0.4,
      mass: 8,
      build: { jamb: 0.015, meeting: 0.01 },
    }),
    /opening/i,
  );
});
