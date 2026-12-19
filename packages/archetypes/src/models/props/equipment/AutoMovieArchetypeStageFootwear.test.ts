import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { inspectArchetypeModel } from "../../../executable/cases/internal/inspectArchetypeModel";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeStageFootwear } from "./AutoMovieArchetypeStageFootwear";

describe("AutoMovieArchetypeStageFootwear", (): void => {
  for (const kind of ["shoe", "sock"] as const)
    test(`walls the ${kind}'s drawn foot cavity and seats the heel on its sole`, (): void => {
      const model = requireArchetypeFixture(
        AutoMovieArchetypeStageFootwear.create({ kind }, 37),
      );
      const { length, width, height } = model.dimensions;
      assert.ok(length !== undefined && width !== undefined && height !== undefined);
      assert.deepEqual(inspectArchetypeModel(model), []);
      const half = length / 2;
      const sole = archetypeExtent(model, "y", ["sole"]);
      const wall = sole.high;
      assert.ok(wall > 0 && wall < height);
      assert.ok(
        Math.abs(archetypeExtent(model, "x", ["left-upper"]).low - width / 2) <= 1e-9,
      );
      assert.ok(
        Math.abs(archetypeExtent(model, "x", ["right-upper"]).high + width / 2) <= 1e-9,
      );
      assert.ok(Math.abs(archetypeExtent(model, "z", ["toe"]).low - half) <= 1e-9);
      assert.ok(Math.abs(archetypeExtent(model, "z", ["heel"]).high + half) <= 1e-9);
      assert.ok(Math.abs(archetypeExtent(model, "y", ["toe"]).high - (wall + height)) <= 1e-9);
      assert.ok(Math.abs(archetypeExtent(model, "x", ["sole"]).size - (width + 2 * wall)) <= 1e-9);

      const wear = model.affordance("wear");
      assert.ok(Math.abs(wear.frame.translation.y - wall) <= 1e-9);
      assert.ok(Math.abs(wear.frame.translation.x) <= 1e-9);
      const up = AutoMovieArchetypeFrame.axis(wear.frame, "y");
      assert.ok(Math.abs(up.x) <= 1e-9 && Math.abs(up.y - 1) <= 1e-9 && Math.abs(up.z) <= 1e-9);

      const opening = model.affordance("opening");
      assert.equal(opening.width, width);
      assert.equal(opening.height, length);

      for (const [id, sign] of [["heelLeft", 1], ["heelRight", -1]] as const) {
        const heel = model.affordance(id);
        assert.ok(Math.abs(heel.frame.translation.x - (sign * (width + wall)) / 2) <= 1e-9);
        assert.ok(Math.abs(heel.frame.translation.y - (wall + height)) <= 1e-9);
        const palm = AutoMovieArchetypeFrame.axis(heel.frame, "y");
        assert.ok(
          Math.abs(palm.x - sign) <= 1e-9 &&
            Math.abs(palm.y) <= 1e-9 &&
            Math.abs(palm.z) <= 1e-9,
        );
      }
      const pull = archetypeExtent(model, "z", ["pull"]);
      assert.ok(pull.high < -half - wall, "the pull loop stands behind the heel");
      const hold = model.affordance("hold");
      assert.ok(
        Math.abs(hold.frame.translation.z - (pull.low + pull.high) / 2) <= 1e-9,
      );
      assert.equal(
        AutoMovieArchetypeStageFootwear.create({ kind, width: 0 }).success,
        false,
      );
    });
});
