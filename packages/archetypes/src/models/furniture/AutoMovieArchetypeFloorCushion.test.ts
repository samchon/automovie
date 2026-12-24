import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { publishedParts } from "../../executable/cases/internal/publishedParts";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeFloorCushion } from "./AutoMovieArchetypeFloorCushion";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";

const FILE = "src/models/furniture/AutoMovieArchetypeFloorCushion.test.ts";
const REFERENCE = AutoMovieArchetypeFloorCushion.REFERENCE;

describe("AutoMovieArchetypeFloorCushion", (): void => {
  test("builds every kind from its authored layout", (): void => {
    for (const params of [
      { kind: "zabuton", ...REFERENCE.zabuton },
      { kind: "pouf", ...REFERENCE.pouf },
      { kind: "beanBag", ...REFERENCE.beanBag },
    ] as const) {
      const built = compiler.model.compile(
        AutoMovieArchetypeFloorCushion.create({
          location: { file: FILE, line: 18, column: 9 },
          ...params,
        }),
      );
      assert.ok(built.success, JSON.stringify(built));
    }
  });

  test("publishes the stated squeeze of the seat and is rigid without one", (): void => {
    // Authored loads and depths: no cushion was measured.
    const squeeze = {
      type: "squeeze",
      area: 0.08,
      readings: [
        { load: 100, depth: 0.02 },
        { load: 400, depth: 0.04 },
      ],
      greatest: 0.05,
      source: "Authored for this test.",
    } as const;
    for (const params of [
      { kind: "zabuton", ...REFERENCE.zabuton },
      { kind: "pouf", ...REFERENCE.pouf },
      { kind: "beanBag", ...REFERENCE.beanBag },
    ] as const)
      for (const stated of [squeeze, undefined]) {
        const model = requireArchetypeFixture(
          compiler.model.compile(
            AutoMovieArchetypeFloorCushion.create({
              location: { file: FILE, line: 48, column: 13 },
              ...params,
              squeeze: stated,
            }),
          ),
        );
        assert.deepEqual(
          requireArchetypeFixture(
            compiler.model.product(model, { type: "yields" }),
          ),
          stated === undefined
            ? {}
            : Object.fromEntries(
                publishedParts({ compiler, publication: model }, "body").map(
                  (id) => [id, stated],
                ),
              ),
        );
      }
  });

  test("reports rims that do not fit in the height", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeFloorCushion.create({
        location: { file: FILE, line: 29, column: 7 },
        kind: "pouf",
        ...REFERENCE.pouf,
        edgeRadius: 0.2,
      }),
    );
    const faults = requireDrawnFaults(built);
    assert.ok(
      faults.some(({ reason }) => /rims fit in the height/.test(reason)),
      JSON.stringify(built),
    );
  });
});
