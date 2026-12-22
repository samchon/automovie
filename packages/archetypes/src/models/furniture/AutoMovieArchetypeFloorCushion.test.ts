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
          location: { file: FILE, line: 19, column: 9 },
          ...params,
        }, 1),
      );
      assert.ok(built.success);
    }
  });

  test("refuses rims that do not fit in the height", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeFloorCushion.create({
        location: { file: FILE, line: 30, column: 7 },
        kind: "pouf",
        ...REFERENCE.pouf,
        edgeRadius: 0.2,
      }, 1),
    );
    assert.ok(!built.success);
  });
});
