import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeSeat } from "./AutoMovieArchetypeSeat";

describe("AutoMovieArchetypeSeat", (): void => {
  test("publishes the stated squeeze of the pan and is rigid without one", (): void => {
    // Authored loads and depths: no seat was measured.
    const squeeze = {
      type: "squeeze",
      area: 0.08,
      readings: [
        { load: 100, depth: 0.01 },
        { load: 400, depth: 0.02 },
      ],
      greatest: 0.03,
      source: "Authored for this test.",
    } as const;
    for (const kind of ["armchair", "office"] as const)
      for (const stated of [squeeze, undefined]) {
        const fixture = openPartFixture({
          seat: AutoMovieArchetypeSeat.part({ kind, mass: 14, squeeze: stated }),
        });
        try {
          const yields = requireArchetypeFixture(
            fixture.compiler.model.product(
              { type: "reference", target: "part-model", id: "seat" },
              { type: "yields" },
            ),
          );
          if (stated === undefined) assert.deepEqual(yields, {});
          else {
            const values = Object.values(yields);
            assert.ok(values.length >= 1, kind);
            for (const entry of values) assert.deepEqual(entry, stated);
          }
        } finally {
          fixture.close();
        }
      }
  });

  test("stands a column on as many spokes as its form states", (): void => {
    const { office } = AutoMovieArchetypeSeat.FORMS;
    assert.ok(office.base === "column");
    const sizes: number[] = [];
    for (const spokes of [4, 5, 8]) {
      const seat = AutoMovieArchetypeSeat.part({
        ...AutoMovieArchetypeSeat.REFERENCE.office,
        form: { ...office, spokes },
        mass: 14,
      });
      sizes.push(Object.keys(seat.uses).length);
      const fixture = openPartFixture({ seat });
      try {
        const appearance = requireArchetypeFixture(fixture.compiler.parts.appearance("seat"));
        for (const piece of ["spoke", "caster"]) {
          const pattern = new RegExp(`(${piece}\\d+)`);
          const matching = new Set(
            appearance.parts
              .map(({ id }) => pattern.exec(id)?.[1])
              .filter((name): name is string => name !== undefined),
          );
          assert.equal(matching.size, spokes, `${piece} count`);
        }
        assert.ok(Math.abs(fixture.extent("seat").min.y) < 1e-9);
      } finally {
        fixture.close();
      }
    }
    assert.equal(sizes[2], sizes[0], "doubling spokes must reuse the declared spoke and caster");
  });
});

for (const params of [
  { kind: "dining", mass: 5, seatWidth: 0.39 },
  { kind: "sofa", places: 3, mass: 20, seatWidth: 0.63 },
  { kind: "office", mass: 15, seatWidth: 0.48, recline: 25 },
  { kind: "stool", mass: 3, seatWidth: 0.32 },
  { kind: "barStool", mass: 4, seatWidth: 0.44 },
] as const)
  test(`high detail keeps the ${params.kind} pan under its contacts`, () => {
    const part = AutoMovieArchetypeSeat.part(params);
    assertPartDetail(part, {
      ports: ["seat"],
      state: params.kind === "office" ? { swivel: 90, recline: 12.5 } : {},
      label: `seat-${params.kind}`,
    });
    if (params.kind === "office")
      assertPartDetail(part, {
        ports: ["seat"],
        state: { swivel: -180, recline: 25 },
        label: "seat-office-reclined",
      });
    const fixture = openPartFixture({ high: { part, detail: "high" } });
    try {
      const appearance = requireArchetypeFixture(fixture.compiler.parts.appearance("high"));
      const pan = appearance.parts.find(({ id }) => /(^|[:\-])pan$/.test(id));
      assert.ok(pan !== undefined, `missing pan for ${params.kind}`);
      assert.equal(pan.geometry.type, "mesh");
      const p = pan.geometry.mesh.positions;
      let width = 0;
      let top = -Infinity;
      for (let i = 0; i < p.length; i += 3) {
        width = Math.max(width, 2 * p[i]!);
        top = Math.max(top, p[i + 1]!);
      }
      const places = params.kind === "sofa" ? params.places : 1;
      assert.ok(Math.abs(width - params.seatWidth * places) <= 1e-6, `width ${width}`);
      const seatY = fixture.port("high", "seat").at[1];
      assert.ok(Math.abs(top + (pan.transform?.translation.y ?? 0) - seatY) <= 1e-6);
    } finally {
      fixture.close();
    }
  });
