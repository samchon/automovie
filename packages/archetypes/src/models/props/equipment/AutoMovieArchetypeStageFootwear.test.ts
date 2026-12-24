import { AutoMovieGeometryTransform } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { inspectArchetypeModel } from "../../../executable/cases/internal/inspectArchetypeModel";
import { WEARABLE_INPUTS } from "../../../executable/cases/internal/WEARABLE_INPUTS";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeStageFootwear } from "./AutoMovieArchetypeStageFootwear";

const location = {
  file: "src/models/props/equipment/AutoMovieArchetypeStageFootwear.test.ts",
  line: 12,
  column: 18,
} as const;

describe("AutoMovieArchetypeStageFootwear", (): void => {
  for (const kind of ["shoe", "sock"] as const)
    test(`walls the ${kind}'s foot cavity and seats the heel on its sole`, (): void => {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeStageFootwear.create(
            { location, kind, ...WEARABLE_INPUTS.stageFootwear },
            37,
          ),
        ),
      );
      const model = publication.model;
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, {
          tables: ["extent"],
          sites: model.affordances.map(({ id }) => id),
        }),
      );
      const { length, width, height } = model.dimensions;
      assert.ok(
        length !== undefined && width !== undefined && height !== undefined,
      );
      assert.deepEqual(inspectArchetypeModel(compiler, publication), []);
      const half = length / 2;
      const sole = archetypeExtent(reader, "y", ["sole"]);
      const wall = sole.high;
      assert.ok(wall > 0 && wall < height);
      assert.ok(
        Math.abs(archetypeExtent(reader, "x", ["left-upper"]).low - width / 2) <=
          1e-9,
      );
      assert.ok(
        Math.abs(
          archetypeExtent(reader, "x", ["right-upper"]).high + width / 2,
        ) <= 1e-9,
      );
      assert.ok(
        Math.abs(archetypeExtent(reader, "z", ["toe"]).high - half - wall) <=
          1e-9,
      );
      assert.ok(
        Math.abs(
          archetypeExtent(reader, "z", ["left-upper"]).high -
            (half - width / 4),
        ) <= 1e-9,
        "the toe rounds off over a quarter of the width",
      );
      assert.ok(
        Math.abs(archetypeExtent(reader, "z", ["heel"]).high + half) <= 1e-9,
      );
      assert.ok(
        Math.abs(archetypeExtent(reader, "y", ["toe"]).high - (wall + height)) <=
          1e-9,
      );
      assert.ok(
        Math.abs(
          archetypeExtent(reader, "x", ["sole"]).size - (width + 2 * wall),
        ) <= 1e-9,
      );

      const wear = model.affordances.find(({ id }) => id === "wear")!;
      assert.ok(Math.abs(wear.frame.translation.y - wall) <= 1e-9);
      assert.ok(Math.abs(wear.frame.translation.x) <= 1e-9);
      const up = AutoMovieGeometryTransform.axis(wear.frame, "y");
      assert.ok(
        Math.abs(up.x) <= 1e-9 &&
          Math.abs(up.y - 1) <= 1e-9 &&
          Math.abs(up.z) <= 1e-9,
      );

      const opening = model.affordances.find(({ id }) => id === "opening")!;
      assert.equal(opening.width, width);
      assert.equal(opening.height, length);

      for (const [id, sign] of [
        ["heelLeft", 1],
        ["heelRight", -1],
      ] as const) {
        const heel = model.affordances.find((contact) => contact.id === id)!;
        assert.ok(
          Math.abs(heel.frame.translation.x - (sign * (width + wall)) / 2) <=
            1e-9,
        );
        assert.ok(
          Math.abs(heel.frame.translation.y - (wall + height)) <= 1e-9,
        );
        const palm = AutoMovieGeometryTransform.axis(heel.frame, "y");
        assert.ok(
          Math.abs(palm.x - sign) <= 1e-9 &&
            Math.abs(palm.y) <= 1e-9 &&
            Math.abs(palm.z) <= 1e-9,
        );
      }
      const pull = archetypeExtent(reader, "z", ["pull"]);
      assert.ok(pull.high < -half - wall, "the pull loop stands behind the heel");
      const hold = model.affordances.find(({ id }) => id === "hold")!;
      assert.ok(
        Math.abs(hold.frame.translation.z - (pull.low + pull.high) / 2) <= 1e-9,
      );
      assert.equal(
        compiler.model.compile(
          AutoMovieArchetypeStageFootwear.create({
            location,
            kind,
            ...WEARABLE_INPUTS.stageFootwear,
            width: 0,
          }),
        ).success,
        false,
      );
    });
});
