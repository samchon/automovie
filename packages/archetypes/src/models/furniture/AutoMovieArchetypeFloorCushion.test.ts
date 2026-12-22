import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeFloorCushion } from "./AutoMovieArchetypeFloorCushion";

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

  test("refuses rims that do not fit in the height", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeFloorCushion.create({
        location: { file: FILE, line: 29, column: 7 },
        kind: "pouf",
        ...REFERENCE.pouf,
        edgeRadius: 0.2,
      }),
    );
    assert.ok(!built.success);
    assert.ok(
      built.errors.some(({ reason }) => /rims fit in the height/.test(reason)),
      JSON.stringify(built),
    );
  });
});
