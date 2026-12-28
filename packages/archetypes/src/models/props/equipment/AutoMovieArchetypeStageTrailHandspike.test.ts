import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { OWN_LONG_TOOL_INPUTS } from "../../../executable/cases/internal/OWN_LONG_TOOL_INPUTS";
import { FIELD_IMPLEMENTS_HANDSPIKE } from "../../../internal/hand-tool-geometry/FIELD_IMPLEMENTS_HANDSPIKE";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeStageTrailHandspike } from "./AutoMovieArchetypeStageTrailHandspike";

const { kind: _kind, mass: OWN_MASS, ...OWN_DIMS } = OWN_LONG_TOOL_INPUTS.trailHandspike;

describe("AutoMovieArchetypeStageTrailHandspike", (): void => {
  test("shares the handspike's weight among positive part masses", (): void => {
    const fixture = openPartFixture({ spike: AutoMovieArchetypeStageTrailHandspike.part({}) });
    try {
      const ref = { type: "reference", target: "part-model", id: "spike" } as const;
      const masses = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "masses" }),
      );
      const parts: [string, number][] = Object.entries(masses);
      assert.ok(parts.length > 0);
      for (const [id, mass] of parts) assert.ok(mass > 0, `${id}: ${mass}`);
      const whole: number = parts.reduce((sum, [, mass]) => sum + mass, 0);
      assert.ok(Math.abs(whole - fixture.weigh("spike").mass) <= 1e-12);
    } finally {
      fixture.close();
    }
  });

  test("widens over its foot, narrows to its end and carries a stop and a ringed strap", (): void => {
    const cases = [
      {
        params: {},
        size: {
          length: FIELD_IMPLEMENTS_HANDSPIKE.length,
          footLength: FIELD_IMPLEMENTS_HANDSPIKE.conical,
          largestDiameter: FIELD_IMPLEMENTS_HANDSPIKE.largest,
          upperDiameter: FIELD_IMPLEMENTS_HANDSPIKE.upper,
          stopHeight: FIELD_IMPLEMENTS_HANDSPIKE.stop,
          stopReach: FIELD_IMPLEMENTS_HANDSPIKE.stopReach,
        },
      },
      { params: { ...OWN_DIMS, kg: OWN_MASS }, size: OWN_DIMS },
    ];
    const fixture = openPartFixture(
      Object.fromEntries(
        cases.map(({ params }, i) => [`h${i}`, AutoMovieArchetypeStageTrailHandspike.part(params)]),
      ),
    );
    try {
      cases.forEach(({ size }, i) => {
        const ref = { type: "reference", target: "part-model", id: `h${i}` } as const;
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
          scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
        const same = (actual: number, expected: number, label: string): void =>
          assert.ok(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, not ${expected}`);
        same(archetypeExtent(reader, "y", partsOf("foot")).size, size.footLength, "the foot");
        same(archetypeExtent(reader, "x", partsOf("foot")).size, size.largestDiameter, "its widest");
        same(archetypeExtent(reader, "y").size, size.length, "the length");
        const stop = archetypeExtent(reader, "y", partsOf("stop"));
        same(stop.high, size.stopHeight, "the stop's far side");
        same(
          archetypeExtent(reader, "z", partsOf("stop")).high,
          0.5 * size.largestDiameter + size.stopReach,
          "the stop stands out",
        );
        const strap = archetypeExtent(reader, "y", partsOf("strap"));
        const ring = archetypeExtent(reader, "z", partsOf("ring"));
        assert.ok(strap.low > 0.9 * size.length && strap.high <= size.length, "the strap near the small end");
        assert.ok(ring.high > archetypeExtent(reader, "z", partsOf("strap")).high, "the ring stands off the strap");
        assert.ok(ring.low < archetypeExtent(reader, "z", partsOf("strap")).high, "the ring is on the strap");
        const grip = affordances.find((a) => a.id === "grip")!;
        assert.ok(grip.surface?.type === "line");
        same(
          2 * grip.surface.radius,
          0.5 * (size.largestDiameter + size.upperDiameter),
          "held midway",
        );
      });
    } finally {
      fixture.close();
    }
  });

  test("refuses a foot as long as the lever", (): void => {
    refusePart(
      AutoMovieArchetypeStageTrailHandspike.part({ ...OWN_DIMS, kg: OWN_MASS, footLength: 1.3 }),
      /stations|height|positive|must/i,
    );
  });

  test("sizes the stop, strap and ring from a custom build", (): void => {
    const fixture = openPartFixture({
      spike: AutoMovieArchetypeStageTrailHandspike.part({
        ...OWN_DIMS,
        kg: OWN_MASS,
        build: { stop: 0.016, strap: 0.05, ring: 0.035, bar: 0.006 },
      }),
    });
    try {
      const ref = { type: "reference", target: "part-model", id: "spike" } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const partsOf = (name: string): string[] =>
        scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
      assert.ok(Math.abs(archetypeExtent(reader, "y", partsOf("stop")).size - 0.016) <= 1e-9);
      assert.ok(Math.abs(archetypeExtent(reader, "y", partsOf("strap")).size - 0.05) <= 1e-9);
    } finally {
      fixture.close();
    }
  });
});
