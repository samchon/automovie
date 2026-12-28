import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeGarmentStorage } from "./AutoMovieArchetypeGarmentStorage";

const REFERENCE = AutoMovieArchetypeGarmentStorage.REFERENCE;

describe("AutoMovieArchetypeGarmentStorage", (): void => {
  test("builds a clothes hanger from its own layout", (): void => {
    readPart(
      AutoMovieArchetypeGarmentStorage.part({
        kind: "clothesHanger",
        ...REFERENCE.clothesHanger,
      }),
      (hanger) => {
        assert.ok(hanger.weigh().mass > 0);
        assert.ok(hanger.sites().includes("hook"));
      },
    );
  });

  test("builds a garment rack from its own layout", (): void => {
    readPart(
      AutoMovieArchetypeGarmentStorage.part({
        kind: "garmentRack",
        ...REFERENCE.garmentRack,
      }),
      (rack) => {
        assert.ok(rack.weigh().mass > 0);
        assert.ok(rack.sites().includes("rail"));
      },
    );
  });

  test("reports a negative width", (): void => {
    refusePart(
      AutoMovieArchetypeGarmentStorage.part({
        kind: "clothesHanger",
        ...REFERENCE.clothesHanger,
        width: -0.1,
      }),
      /positive|width|volume|station/i,
    );
  });

  test("shapes a clothes hanger's shoulders from a custom build", (): void => {
    const fixture = openPartFixture({
      standard: AutoMovieArchetypeGarmentStorage.part({
        kind: "clothesHanger",
        ...REFERENCE.clothesHanger,
      }),
      steeper: AutoMovieArchetypeGarmentStorage.part({
        kind: "clothesHanger",
        ...REFERENCE.clothesHanger,
        build: {
          arm: AutoMovieArchetypeGarmentStorage.BUILD.arm.map((section) =>
            section.out > 0 && section.out < 1
              ? { ...section, fall: Math.min(0.98, section.fall + 0.15) }
              : section,
          ),
        },
      }),
    });
    try {
      assert.ok(
        fixture.port("steeper", "leftShoulder").at[1] <
          fixture.port("standard", "leftShoulder").at[1],
      );
    } finally {
      fixture.close();
    }
  });
});
