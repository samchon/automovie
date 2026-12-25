import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeGarmentStorage } from "./AutoMovieArchetypeGarmentStorage";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";

const REFERENCE = AutoMovieArchetypeGarmentStorage.REFERENCE;

describe("AutoMovieArchetypeGarmentStorage", (): void => {
  test("builds a clothes hanger from its own layout", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeGarmentStorage.create({
        kind: "clothesHanger",
        ...REFERENCE.clothesHanger,
      }),
    );
    assert.ok(built.success);
  });

  test("builds a garment rack from its own layout", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeGarmentStorage.create({
        kind: "garmentRack",
        ...REFERENCE.garmentRack,
      }),
    );
    assert.ok(built.success);
  });

  test("reports a negative width, naming it", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeGarmentStorage.create({
        kind: "clothesHanger",
        ...REFERENCE.clothesHanger,
        width: -0.1,
      }),
    );
    const faults = requireDrawnFaults(built);
    assert.ok(faults.some(({ segments }) => segments.includes("width")));
  });

  test("shapes a clothes hanger's shoulders from a custom build", (): void => {
    const standard = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeGarmentStorage.create({
          kind: "clothesHanger",
          ...REFERENCE.clothesHanger,
        }),
      ),
    );
    const steeper = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeGarmentStorage.create({
          kind: "clothesHanger",
          ...REFERENCE.clothesHanger,
          build: {
            arm: AutoMovieArchetypeGarmentStorage.BUILD.arm.map((section) =>
              section.out > 0 && section.out < 1
                ? { ...section, fall: Math.min(0.98, section.fall + 0.15) }
                : section,
            ),
            flat: { across: 0.3, up: 0.4 },
          },
        }),
      ),
    );
    const shoulderY = (built: typeof standard) =>
      built.model.affordances.find(({ id }) => id === "leftShoulder")!.frame.translation.y;
    assert.ok(shoulderY(steeper) < shoulderY(standard));
  });
});
