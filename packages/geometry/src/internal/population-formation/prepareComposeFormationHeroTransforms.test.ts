import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieFormationMotionState,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { watchMath } from "../test/watchMath";
import { prepareComposeFormationHeroTransform } from "./prepareComposeFormationHeroTransform";
import { prepareComposeFormationHeroTransforms } from "./prepareComposeFormationHeroTransforms";
import { prepareTransformFormationPoints } from "./prepareTransformFormationPoints";

/** Rounding of some products of lengths up to about ten metres. */
const EPSILON: number = 1e-13;

const { rotateVector } = AutoMovieGeometryQuaternion;

function standing(
  x: number,
  y: number,
  z: number,
  rotation: IAutoMovieTransform["rotation"] = { x: 0, y: 0, z: 0, w: 1 },
): IAutoMovieTransform {
  return { translation: { x, y, z }, rotation, scale: { x: 1, y: 2, z: 3 } };
}

describe("prepareComposeFormationHeroTransforms", () => {
  const ANCHOR: IAutoMovieVector3 = { x: 10, y: 1, z: -5 };
  // The unit faces +X, turns by another quarter, doubles its files, triples its ranks and
  // rolls a quarter about the world's +Z, which takes +X to +Y and +Y to -X.
  const STATE: IAutoMovieFormationMotionState = {
    translation: { x: 1, y: 2, z: 3 },
    facingOffsetDeg: 90,
    tilt: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
    spacingScale: { lateral: 2, depth: 3 },
  };

  test("carries several heroes with a turning, spreading and rolling unit", () => {
    // The first is 2 m to the unit's own +X, the second 3 m ahead of it and 2 m up.
    const side: IAutoMovieTransform = standing(10, 1, -7);
    // Laid back a quarter turn about its own +X, its up axis is its front.
    const front: IAutoMovieTransform = standing(
      13, 3, -5, { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
    );
    const at = prepareComposeFormationHeroTransforms([side, front], ANCHOR, 90)(STATE);

    // Facing -Z, 4 m to the side lie along -X, which the roll takes to -Y of the pivot (11, 3, -2).
    const first: IAutoMovieTransform = at(0, side);
    assert.ok(vclose(first.translation, { x: 11, y: -1, z: -2 }, EPSILON), JSON.stringify(first));
    // The quarter turn takes the front to +X and the roll takes that to +Y.
    assert.ok(vclose(rotateVector(first.rotation, { x: 0, y: 0, z: 1 }), { x: 0, y: 1, z: 0 }, EPSILON));
    assert.ok(vclose(rotateVector(first.rotation, { x: 0, y: 1, z: 0 }), { x: -1, y: 0, z: 0 }, EPSILON));

    // 9 m ahead lie along -Z, which the roll keeps, and the 2 m of height point along -X.
    const second: IAutoMovieTransform = at(1, front);
    assert.ok(vclose(second.translation, { x: 9, y: 3, z: -11 }, EPSILON), JSON.stringify(second));
    assert.ok(vclose(rotateVector(second.rotation, { x: 0, y: 0, z: 1 }), { x: 1, y: 0, z: 0 }, EPSILON));
    assert.ok(vclose(rotateVector(second.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: 1, z: 0 }, EPSILON));

    // Its own step stays in the axes of the world.
    const stepped: IAutoMovieTransform = at(0, { ...side, translation: { x: 10, y: 1, z: -6 } });
    assert.ok(vclose(stepped.translation, { x: 11, y: -1, z: -1 }, EPSILON), JSON.stringify(stepped));
    assert.deepEqual(stepped.scale, side.scale);
    assert.notEqual(stepped.scale, side.scale);
  });

  test("puts a hero that has not left its base exactly where its slot goes", () => {
    const bases = [standing(0.1, 0.2, 0.3), standing(-7.7, 1.9, 5.3)];
    const at = prepareComposeFormationHeroTransforms(bases, ANCHOR, 37)(STATE);
    const slot = prepareTransformFormationPoints(ANCHOR, 37)(STATE);
    for (const [i, base] of bases.entries())
      assert.deepEqual(at(i, base).translation, slot(base.translation));
  });

  test("turns its frame once for each state, however many heroes stand in it", () => {
    // Above 45 degrees the frame reduces its angle once for both values, and the yaw reduces
    // half of it for the sine and again for the cosine.
    const STATE_TURNS: number = 3;
    const states: IAutoMovieFormationMotionState[] = Array.from({ length: 5 }, (_, i) => ({
      ...STATE, facingOffsetDeg: 100 + i,
    }));
    for (const count of [4, 8]) {
      const bases = Array.from({ length: count }, (_, i) => standing(i, 0, 2 * i));
      const shared: IAutoMovieTransform[] = [];
      const apart: IAutoMovieTransform[] = [];
      const reductions: number = watchMath("trunc", (): void => {
        const read = prepareComposeFormationHeroTransforms(bases, ANCHOR);
        for (const state of states) {
          const at = read(state);
          for (const [i, base] of bases.entries()) shared.push(at(i, base));
        }
      }).length;
      const control: number = watchMath("trunc", (): void => {
        const readers = bases.map((base) => prepareComposeFormationHeroTransform(base, ANCHOR));
        for (const state of states)
          for (const [i, base] of bases.entries()) apart.push(readers[i]!(base, state));
      }).length;
      const bound: number = STATE_TURNS * states.length;
      assert.ok(reductions > 0 && reductions <= bound, `${reductions} reductions of ${count} heroes`);
      assert.ok(control > bound, `${control} reductions of ${count} heroes`);
      assert.deepEqual(shared, apart);
    }
  });
});
