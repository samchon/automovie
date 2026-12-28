import { AutoMovieGeometryTransform } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { WEARABLE_INPUTS } from "../../../executable/cases/internal/WEARABLE_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeStageFootwear } from "./AutoMovieArchetypeStageFootwear";

const { mass: FOOT_MASS, ...FOOT_DIMS } = WEARABLE_INPUTS.stageFootwear;

describe("AutoMovieArchetypeStageFootwear", (): void => {
  for (const kind of ["shoe", "sock"] as const)
    test(`walls the ${kind}'s foot cavity and seats the heel on its sole`, (): void => {
      const fixture = openPartFixture({
        foot: AutoMovieArchetypeStageFootwear.part({ kind, ...FOOT_DIMS, kg: FOOT_MASS }),
      });
      try {
        const ref = { type: "reference", target: "part-model", id: "foot" } as const;
        const scene = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "scene" }),
        );
        const affordances = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "affordances" }),
        );
        const reader = requireArchetypeFixture(
          fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
        );
        const partsOf = (name: string): string[] =>
          scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
        const { length, width, height } = FOOT_DIMS;
        const half = length / 2;
        const sole = archetypeExtent(reader, "y", partsOf("sole"));
        const wall = sole.high;
        assert.ok(wall > 0 && wall < height);
        assert.ok(Math.abs(archetypeExtent(reader, "x", partsOf("left-upper")).low - width / 2) <= 1e-9);
        assert.ok(Math.abs(archetypeExtent(reader, "x", partsOf("right-upper")).high + width / 2) <= 1e-9);
        assert.ok(Math.abs(archetypeExtent(reader, "z", partsOf("toe")).high - half - wall) <= 1e-9);
        assert.ok(
          Math.abs(archetypeExtent(reader, "z", partsOf("left-upper")).high - (half - width / 4)) <= 1e-9,
          "the toe rounds off over a quarter of the width",
        );
        assert.ok(Math.abs(archetypeExtent(reader, "z", partsOf("heel")).high + half) <= 1e-9);
        assert.ok(Math.abs(archetypeExtent(reader, "y", partsOf("toe")).high - (wall + height)) <= 1e-9);
        assert.ok(Math.abs(archetypeExtent(reader, "x", partsOf("sole")).size - (width + 2 * wall)) <= 1e-9);

        const wear = affordances.find(({ id }) => id === "wear")!;
        assert.ok(Math.abs(wear.frame.translation.y - wall) <= 1e-9);
        assert.ok(Math.abs(wear.frame.translation.x) <= 1e-9);
        const up = AutoMovieGeometryTransform.axis(wear.frame, "y");
        assert.ok(Math.abs(up.x) <= 1e-9 && Math.abs(up.y - 1) <= 1e-9 && Math.abs(up.z) <= 1e-9);

        const opening = affordances.find(({ id }) => id === "mouth")!;
        assert.ok(opening.surface?.type === "patch");
        const xs = opening.surface.outline.map(({ x }) => x);
        const zs = opening.surface.outline.map(({ z }) => z);
        assert.ok(Math.abs(Math.max(...xs) - Math.min(...xs) - width) <= 1e-12);
        assert.ok(Math.abs(Math.max(...zs) - Math.min(...zs) - length) <= 1e-12);

        for (const [id, sign] of [
          ["leftGrip", 1],
          ["rightGrip", -1],
        ] as const) {
          const heel = affordances.find((contact) => contact.id === id)!;
          assert.ok(Math.abs(heel.frame.translation.x - (sign * (width + wall)) / 2) <= 1e-9);
          assert.ok(Math.abs(heel.frame.translation.y - (wall + height)) <= 1e-9);
          const palm = AutoMovieGeometryTransform.axis(heel.frame, "y");
          assert.ok(Math.abs(palm.x - sign) <= 1e-9 && Math.abs(palm.y) <= 1e-9 && Math.abs(palm.z) <= 1e-9);
        }
        const pull = archetypeExtent(reader, "z", partsOf("pull"));
        assert.ok(pull.high < -half - wall, "the pull loop stands behind the heel");
        const hold = affordances.find(({ id }) => id === "grip")!;
        assert.ok(Math.abs(hold.frame.translation.z - (pull.low + pull.high) / 2) <= 1e-9);
      } finally {
        fixture.close();
      }
    });

  test("refuses non-positive footwear dimensions", (): void => {
    refusePart(
      AutoMovieArchetypeStageFootwear.part({ kind: "shoe", ...FOOT_DIMS, pullSpan: 0 }),
      /stations|positive|must be/i,
    );
  });
});
