import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFormationMotionState, IAutoMovieTransform } from "@automovie/interface";

import { watchMath } from "../test/watchMath";
import { prepareComposeFormationHeroTransform } from "./prepareComposeFormationHeroTransform";

const close = (a: number, b: number): boolean => Math.abs(a - b) < 1e-14;

function motion(facingOffsetDeg: number): IAutoMovieFormationMotionState {
  return { translation: { x: 0, y: 0, z: 0 }, facingOffsetDeg, spacingScale: { lateral: 1, depth: 1 } };
}

describe("prepareComposeFormationHeroTransform", () => {
  const base: IAutoMovieTransform = {
    translation: { x: 2, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  const compose = prepareComposeFormationHeroTransform(base, { x: 0, y: 0, z: 0 });

  test("places a hero at its designed slot when it has not moved", () => {
    const placed = compose(base, motion(0));
    assert.deepEqual(placed.translation, { x: 2, y: 0, z: 0 });
    assert.ok(close(placed.rotation.w, 1));
  });

  test("turns the slot about the anchor and yaws the hero by the unit facing", () => {
    // A 90-degree yaw carries the slot at +2 X onto -2 Z.
    const placed = compose(base, motion(90));
    assert.ok(close(placed.translation.x, 0) && close(placed.translation.z, -2), JSON.stringify(placed));
    // A yaw by θ about +Y is (0, sin θ/2, 0, cos θ/2).
    assert.ok(close(placed.rotation.y, Math.SQRT1_2) && close(placed.rotation.w, Math.SQRT1_2));
    assert.ok(close(placed.rotation.x, 0) && close(placed.rotation.z, 0));
  });

  test("keeps the lean of its slot while the unit turns", () => {
    // Laid back a quarter turn about +X, its up axis is +Z; the unit's yaw takes that to +X.
    const leaning: IAutoMovieTransform = { ...base, rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } };
    const { rotation } = prepareComposeFormationHeroTransform(leaning, { x: 0, y: 0, z: 0 })(leaning, motion(90));
    assert.ok(
      close(rotation.x, 0.5) && close(rotation.y, 0.5) && close(rotation.z, -0.5) && close(rotation.w, 0.5),
      JSON.stringify(rotation),
    );
  });

  test("adds the authored displacement in world axes and copies the scale", () => {
    const source: IAutoMovieTransform = { ...base, translation: { x: 2, y: 0, z: 1 }, scale: { x: 2, y: 2, z: 2 } };
    const placed = compose(source, motion(90));
    // The +1 Z step is not turned by the unit's facing.
    assert.ok(close(placed.translation.x, 0) && close(placed.translation.z, -1), JSON.stringify(placed));
    assert.deepEqual(placed.scale, { x: 2, y: 2, z: 2 });
    assert.notEqual(placed.scale, source.scale);
  });

  test("turns its base back once for all states", () => {
    // Above 45 degrees the frame reduces its angle once for both values, and the yaw reduces
    // half of it for the sine and again for the cosine.
    const STATE_TURNS: number = 3;
    for (const states of [8, 16]) {
      const motions = Array.from({ length: states }, (_, i) => motion(100 + i));
      const anchor = { x: 1, y: 2, z: 3 };
      const kept: IAutoMovieTransform[] = [];
      const fresh: IAutoMovieTransform[] = [];
      const reductions: number = watchMath("trunc", (): void => {
        const read = prepareComposeFormationHeroTransform(base, anchor, 100);
        for (const at of motions) kept.push(read(base, at));
      }).length;
      const control: number = watchMath("trunc", (): void => {
        for (const at of motions)
          fresh.push(prepareComposeFormationHeroTransform(base, anchor, 100)(base, at));
      }).length;
      const bound: number = STATE_TURNS * states + 1;
      assert.ok(reductions > 0 && reductions <= bound, `${reductions} reductions`);
      assert.ok(control > bound, `${control} reductions`);
      assert.deepEqual(kept, fresh);
    }
  });
});
