import assert from "node:assert/strict";
import { test } from "vitest";

import { WRIST_INPUTS } from "../../../executable/cases/internal/WRIST_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeHandcuffs } from "./AutoMovieArchetypeHandcuffs";

test("both pairs keep the lock spacing, grip and two wrist sockets at their own closure", () => {
  const cases = [
    ["700C", 0.048, 0.283],
    ["700C-6X", 0.1397, 0.298],
  ] as const;
  const fixture = openPartFixture(
    Object.fromEntries(
      cases.map(([id]) => [
        id,
        AutoMovieArchetypeHandcuffs.part({ model: id, perimeter: WRIST_INPUTS[id].perimeter }),
      ]),
    ),
  );
  try {
    for (const [id, chain, mass] of cases) {
      const specimen = WRIST_INPUTS[id];
      const ref = { type: "reference", target: "part-model", id } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const partsOf = (name: string): string[] =>
        scene.parts.map(({ id: pid }) => pid).filter((pid) => pid === name || pid.startsWith(`${name}:`));
      const site = (name: string) => {
        const found = affordances.find((a) => a.id === name);
        assert.ok(found, name);
        return found;
      };
      const left = archetypeExtent(reader, "x", partsOf("wornBox"));
      const right = archetypeExtent(reader, "x", partsOf("linkedBox"));
      assert.ok(Math.abs(right.low - left.high - chain) <= 1e-12);
      const grip = site("grip");
      assert.ok(grip.surface?.type === "line");
      const gripLength: number = Math.abs(
        grip.surface.points[1]!.x - grip.surface.points[0]!.x,
      );
      assert.ok(Math.abs(gripLength - chain) <= 1e-12);
      assert.ok(Math.abs(fixture.weigh(id).mass - mass) <= 1e-12);
      const a = site("wear").frame.translation;
      const b = site("linkedWear").frame.translation;
      assert.ok(a.x < 0 && Math.abs(a.x + b.x) <= 1e-12);
      assert.equal(a.z, b.z);
      assert.ok(Math.abs(a.z * 2 * Math.PI + specimen.perimeter) <= 1e-12);
    }
  } finally {
    fixture.close();
  }
});

test("refuses non-positive chain or cuff dimensions", () => {
  const { chain: _, ...hardware } = WRIST_INPUTS["700C"];
  refusePart(AutoMovieArchetypeHandcuffs.part({ ...hardware, chain: 0 }), /stations|positive|chain|must be/i);
  refusePart(AutoMovieArchetypeHandcuffs.part({ ...hardware, kg: 0 }), /positive|mass|kg|must be/i);
});
