import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeGarmentStorage } from "./AutoMovieArchetypeGarmentStorage";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";

const FILE = "src/models/furniture/AutoMovieArchetypeGarmentStorage.test.ts";
const REFERENCE = AutoMovieArchetypeGarmentStorage.REFERENCE;

describe("AutoMovieArchetypeGarmentStorage", (): void => {
  test("builds a clothes hanger from its authored layout", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeGarmentStorage.create({
        location: { file: FILE, line: 13, column: 7 },
        kind: "clothesHanger",
        ...REFERENCE.clothesHanger,
      }),
    );
    assert.ok(built.success);
  });

  test("builds a garment rack from its authored layout", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeGarmentStorage.create({
        location: { file: FILE, line: 24, column: 7 },
        kind: "garmentRack",
        ...REFERENCE.garmentRack,
      }),
    );
    assert.ok(built.success);
  });

  test("reports a negative width, naming it", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeGarmentStorage.create({
        location: { file: FILE, line: 35, column: 7 },
        kind: "clothesHanger",
        ...REFERENCE.clothesHanger,
        width: -0.1,
      }),
    );
    const faults = requireDrawnFaults(built);
    assert.ok(faults.some(({ segments }) => segments.includes("width")));
  });
});
