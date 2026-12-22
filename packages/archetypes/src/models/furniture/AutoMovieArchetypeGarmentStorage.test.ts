import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeGarmentStorage } from "./AutoMovieArchetypeGarmentStorage";

const FILE = "src/models/furniture/AutoMovieArchetypeGarmentStorage.test.ts";

describe("AutoMovieArchetypeGarmentStorage", (): void => {
  test("builds a clothes hanger from its authored layout", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeGarmentStorage.create({
        location: { file: FILE, line: 12, column: 7 },
        kind: "clothesHanger",
        ...AutoMovieArchetypeGarmentStorage.REFERENCE.clothesHanger,
      }, 1),
    );
    assert.ok(built.success);
  });

  test("builds a garment rack from its authored layout", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeGarmentStorage.create({
        location: { file: FILE, line: 23, column: 7 },
        kind: "garmentRack",
        ...AutoMovieArchetypeGarmentStorage.REFERENCE.garmentRack,
      }, 1),
    );
    assert.ok(built.success);
  });

  test("refuses a width outside its authored limit, naming it", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeGarmentStorage.create({
        location: { file: FILE, line: 34, column: 7 },
        kind: "clothesHanger",
        ...AutoMovieArchetypeGarmentStorage.REFERENCE.clothesHanger,
        width: -0.1,
      }, 1),
    );
    assert.ok(!built.success);
    assert.ok(built.errors.some(({ segments }) => segments.includes("width")));
  });

  test("refuses a hook wire as thick as its curl, naming it", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeGarmentStorage.create({
        location: { file: FILE, line: 47, column: 7 },
        kind: "clothesHanger",
        ...AutoMovieArchetypeGarmentStorage.REFERENCE.clothesHanger,
        hookWire: 0.03,
      }, 1),
    );
    assert.ok(!built.success);
    assert.ok(built.errors.some(({ segments }) => segments.includes("hookWire")));
  });

  test("refuses a post wider than the rack width, naming it", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeGarmentStorage.create({
        location: { file: FILE, line: 60, column: 7 },
        kind: "garmentRack",
        ...AutoMovieArchetypeGarmentStorage.REFERENCE.garmentRack,
        postDiameter: 1.5,
      }, 1),
    );
    assert.ok(!built.success);
    assert.ok(built.errors.some(({ segments }) => segments.includes("postDiameter")));
  });
});
