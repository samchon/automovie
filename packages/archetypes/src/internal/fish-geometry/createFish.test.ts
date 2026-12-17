import { AutoMovieCoreEntity } from "@automovie/core";
import type { IAutoMovieArticulatedRig, IAutoMovieEntity } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createFish } from "./createFish";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

test("is an entity whose links chain head to tail and bend 45 degrees either way", (): void => {
  const entity: IAutoMovieEntity = AutoMovieCoreEntity.fromModel(requireArchetypeFixture(createFish({})));
  const bone = (id: string): IAutoMovieArticulatedRig.IBone<string> =>
    entity.rig.bones.find(({ bone }) => bone === id)!;
  for (let k: number = 1; k <= 5; k++) {
    const link = bone(`segment${k}`);
    assert.equal(link.parent, k === 1 ? "root" : `segment${k - 1}`);
    assert.deepEqual(
      link.joint.type === "revolute" ? link.joint.limit : null,
      { type: "range", min: -45, max: 45 },
    );
  }
});
