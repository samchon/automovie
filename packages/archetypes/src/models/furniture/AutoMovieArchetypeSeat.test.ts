import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { publishedParts } from "../../executable/cases/internal/publishedParts";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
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
        const model = requireArchetypeFixture(
          compiler.model.compile(
            AutoMovieArchetypeSeat.create({ kind, mass: 14, squeeze: stated }),
          ),
        );
        assert.deepEqual(
          requireArchetypeFixture(
            compiler.model.product(model, { type: "yields" }),
          ),
          stated === undefined
            ? {}
            : Object.fromEntries(
                publishedParts({ compiler, publication: model }, "seat").map(
                  (id) => [id, stated],
                ),
              ),
        );
      }
  });

  test("stands a column on as many spokes as its form states", (): void => {
    const { office } = AutoMovieArchetypeSeat.FORMS;
    assert.ok(office.base === "column");
    for (const spokes of [4, 5]) {
      const seat = AutoMovieArchetypeSeat.create({
        ...AutoMovieArchetypeSeat.REFERENCE.office,
        form: { ...office, spokes },
        mass: 14,
      });
      const { model } = prepareArchetype(seat);
      for (const part of ["spoke", "caster"])
        assert.deepEqual(
          model.parts.map(({ name }) => name).filter((name) => name?.startsWith(`${part}-`)),
          Array.from({ length: spokes }, (_, index) => `${part}-${index}`),
        );
    }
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
    const create = AutoMovieArchetypeSeat.create;
    const seed = 17;
    const low = create({ ...params, detail: "low" }, seed);
    const high = create({ ...params, detail: "high" }, seed);
    assert.deepEqual(create(params, seed), low);
    assertArchetypeDetail(low, high, params.kind === "office"
      ? [{ swivel: [90], recline: [12.5] }, { swivel: [-180], recline: [25] }]
      : []);
    const { model, site } = prepareArchetype(high);
    const pan = model.parts.find(({ id }) => id === "seat")!;
    assert.ok(pan.geometry.type === "mesh");
    const p = pan.geometry.mesh.positions;
    let width = 0;
    let top = -Infinity;
    for (let i = 0; i < p.length; i += 3) {
      width = Math.max(width, 2 * p[i]!);
      top = Math.max(top, p[i + 1]!);
    }
    const places = params.kind === "sofa" ? params.places : 1;
    assert.ok(Math.abs(width - params.seatWidth * places) <= 1e-12, `width ${width}`);
    assert.ok(Math.abs(top + pan.transform!.translation.y - site("seat").y) <= 1e-12);
    if (params.kind !== "stool" && params.kind !== "barStool") return;
    let underside = 0;
    for (let i = 0; i < p.length; i += 3)
      if (Math.abs(p[i + 1]! + top) <= 1e-12)
        underside = Math.max(underside, p[i]!);
    assert.ok(underside > 0 && underside < width / 2);
    const legs = model.parts.filter(({ id }) => id.startsWith("leg-"));
    assert.equal(legs.length, 4);
    for (const leg of legs) {
      assert.ok(leg.geometry.type === "mesh");
      const q = leg.geometry.mesh.positions;
      const { x, y, z } = leg.transform!.translation;
      let joint = -Infinity;
      for (let j = 1; j < q.length; j += 3) joint = Math.max(joint, q[j]!);
      assert.ok(Math.abs(y + joint - (pan.transform!.translation.y - top)) <= 1e-12);
      let radius = 0;
      for (let j = 0; j < q.length; j += 3)
        if (Math.abs(q[j + 1]! - joint) <= 1e-12) radius = Math.max(radius, q[j]!);
      assert.ok(radius > 0 && Math.sqrt(x * x + z * z) + radius <= underside + 1e-12);
    }
  });
