import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeFloorCushion } from "./AutoMovieArchetypeFloorCushion";

const REFERENCE = AutoMovieArchetypeFloorCushion.REFERENCE;

describe("AutoMovieArchetypeFloorCushion", (): void => {
  test("builds every kind from its own layout", (): void => {
    for (const params of [
      { kind: "zabuton", ...REFERENCE.zabuton },
      { kind: "pouf", ...REFERENCE.pouf },
      { kind: "beanBag", ...REFERENCE.beanBag },
    ] as const) {
      readPart(AutoMovieArchetypeFloorCushion.part(params), (cushion) => {
        assert.ok(cushion.weigh().mass > 0, params.kind);
        assert.ok(cushion.sites().includes("seat"), params.kind);
      });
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
        const fixture = openPartFixture({
          cushion: AutoMovieArchetypeFloorCushion.part({
            ...params,
            squeeze: stated,
          }),
        });
        try {
          const yields = requireArchetypeFixture(
            fixture.compiler.model.product(
              { type: "reference", target: "part-model", id: "cushion" },
              { type: "yields" },
            ),
          );
          if (stated === undefined) assert.deepEqual(yields, {});
          else {
            const values = Object.values(yields);
            assert.ok(values.length >= 1, params.kind);
            for (const entry of values) assert.deepEqual(entry, stated);
          }
        } finally {
          fixture.close();
        }
      }
  });

  test("reports rims that do not fit in the height", (): void => {
    refusePart(
      AutoMovieArchetypeFloorCushion.part({
        kind: "pouf",
        ...REFERENCE.pouf,
        edgeRadius: 0.2,
      }),
      /round|radius|station|positive|fit/i,
    );
  });
});
