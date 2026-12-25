import type { IAutoMovieCompilerOwner } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { postMotion } from "../test/staged/postMotion";
import { prepareTestScene } from "../test/staged/prepareTestScene";
import type { IShotReader } from "./IShotReader";
import { continuity } from "./continuity";

test("compares two plays of one scene, and says of any other pair that their scenes differ", (): void => {
  const origin = { x: 0, y: 0, z: 0 };
  function shot(id: string, x: number, scope: readonly IAutoMovieCompilerOwner[] = []): IShotReader {
    const staged = prepareTestScene(postMotion({ ...origin, x }, origin));
    assert.ok(staged.success);
    return { binding: { scene: { target: "scene", id, scope } }, staged: staged.value } as unknown as IShotReader;
  }
  const requirement = { node: "post", component: "translation", tolerance: 0.25 } as const;
  const act: IAutoMovieCompilerOwner = { type: "sequence", id: "act" };
  assert.deepEqual(continuity(shot("yard", 0), shot("yard", 0.25), 1, 1, requirement), { compared: "links", part: "post", change: 0.25 });
  for (const other of [shot("barn", 0), shot("yard", 0, [act])])
    assert.equal(continuity(shot("yard", 0), other, 1, 1, requirement), "The two plays show different scenes.");
  assert.equal(continuity(shot("yard", 0, [act]), shot("yard", 0, [{ ...act, id: "other" }]), 1, 1, requirement),
    "The two plays show different scenes.");
});
