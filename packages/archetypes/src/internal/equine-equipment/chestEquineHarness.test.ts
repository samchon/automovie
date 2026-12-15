import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeEquine } from "../../animals/equine/AutoMovieArchetypeEquine";
import { AutoMovieArchetypeHorse } from "../../animals/equine/AutoMovieArchetypeHorse";
import { chestEquineHarness } from "./chestEquineHarness";

const RIG: AutoMovieArchetypeEquine.IRig = AutoMovieArchetypeEquine.rig({
  withersHeight: 1.6,
  girth: AutoMovieArchetypeHorse.PROFILE.girth(1.6),
});

/** How far the collar reaches forward of the trunk's front end's base. */
const FORWARD: number =
  (RIG.draft.x * RIG.barrel.halfDepth) / RIG.barrel.halfWidth;

describe("chestEquineHarness", (): void => {
  test("starts at the point of draft on the +X side and crosses the chest's front", (): void => {
    const side: IAutoMovieVector3 = chestEquineHarness(RIG, 0);
    assert.deepEqual(side, { x: RIG.draft.x, y: RIG.draft.y, z: RIG.trunk / 2 });
    const front: IAutoMovieVector3 = chestEquineHarness(RIG, Math.PI / 2);
    assert.ok(Math.abs(front.x) < 1e-15);
    assert.ok(Math.abs(front.z - (RIG.trunk / 2 + FORWARD)) < 1e-15);
    const other: IAutoMovieVector3 = chestEquineHarness(RIG, Math.PI);
    assert.ok(Math.abs(other.x + RIG.draft.x) < 1e-15);
  });

  test("keeps every point on the level ellipse at the draft's height", (): void => {
    for (const angle of [0.3, 1, 2.5]) {
      const point: IAutoMovieVector3 = chestEquineHarness(RIG, angle);
      assert.equal(point.y, RIG.draft.y);
      assert.ok(
        Math.abs(
          (point.x / RIG.draft.x) ** 2 +
            ((point.z - RIG.trunk / 2) / FORWARD) ** 2 -
            1,
        ) < 1e-12,
      );
    }
  });
});
