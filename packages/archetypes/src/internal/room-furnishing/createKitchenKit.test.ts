import assert from "node:assert/strict";
import { AutoMovieCoreFraming } from "@automovie/core";
import type { IAutoMovieModel, IAutoMoviePropBox } from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { deriveArchetypeSeed } from "../seeded-parameters/deriveArchetypeSeed";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

describe("createKitchenKit", (): void => {
  test("stands the range's top level with the counters on either side", (): void => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const result = AutoMovieArchetypeEnvironment.create({
        id: "flat",
        entries: [
          {
            id: "room",
            content: requireArchetypeFixture(
              AutoMovieArchetypeEnvironmentFurnishing.kitchenKit(
                { room: { width: 5.85, depth: 3.85 } },
                deriveArchetypeSeed(seed, "flat/room"),
              ),
            ),
          },
        ],
      });
      assert.ok(result.success, JSON.stringify(result));
      const top = (role: string): number => {
        const model: IAutoMovieModel = result.value.runtime.models.find(
          (candidate: IAutoMovieModel): boolean =>
            candidate.id === `flat/room/${role}`,
        )!;
        const rest: IAutoMoviePropBox =
          AutoMovieCoreFraming.computeModelRestExtent(model)!;
        return rest.max.y;
      };
      const range: number = top("range");
      for (const counter of ["counter-1", "counter-2"])
        assert.ok(
          Math.abs(range - top(counter)) < 1e-9,
          `seed ${seed}: range top ${range} against ${counter} top ${top(counter)}`,
        );
    }
  });
});
