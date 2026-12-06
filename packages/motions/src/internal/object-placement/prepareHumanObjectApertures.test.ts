import type {
  AutoMovieAffordanceKind,
  IAutoMovieAffordance,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanObjectApertures } from "./prepareHumanObjectApertures";

/** No turn. */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** An affordance at a local point with an optional width and height. */
function affordance(
  id: string,
  kind: AutoMovieAffordanceKind,
  translation: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  extent: { width?: number; height?: number },
): IAutoMovieAffordance {
  return {
    id,
    kind,
    frame: { translation, rotation, scale: { x: 1, y: 1, z: 1 } },
    extent: null,
    ...extent,
  };
}

/** Whether two vectors agree to rounding. */
function near(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return Math.abs(a.x - b.x) <= 1e-12 && Math.abs(a.y - b.y) <= 1e-12 && Math.abs(a.z - b.z) <= 1e-12;
}

test("places an opening by the object's yaw, with a level unit width axis", () => {
  const openings = prepareHumanObjectApertures({
    affordances: [affordance("door", "aperture", { x: 0, y: 1, z: 0 }, IDENTITY, { width: 0.9, height: 2 })],
  })({ at: { x: 1, y: 0, z: 0 }, yaw: 90 });
  // A quarter turn about +Y takes local +X to −Z; the opening's local (0, 1, 0)
  // is on the turn axis, so it stands at (1, 1, 0).
  assert.equal(openings.length, 1);
  assert.equal(openings[0]!.id, "door");
  assert.ok(near(openings[0]!.at, { x: 1, y: 1, z: 0 }));
  assert.ok(near(openings[0]!.across, { x: 0, y: 0, z: -1 }));
  assert.equal(openings[0]!.width, 0.9);
  assert.equal(openings[0]!.height, 2);
});

test("skips openings without an extent, other kinds and a vertical width axis", () => {
  const openings = prepareHumanObjectApertures({
    affordances: [
      affordance("hatch", "aperture", { x: 0, y: 2, z: 0 }, IDENTITY, { width: 1 }),
      affordance("knob", "knob", { x: 0, y: 1, z: 0 }, IDENTITY, { width: 0.1, height: 0.1 }),
      // A quarter turn about +Z stands the width axis straight up.
      affordance("chute", "aperture", { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }, {
        width: 0.5,
        height: 0.5,
      }),
    ],
  })({ at: { x: 0, y: 0, z: 0 }, yaw: 0 });
  assert.deepEqual(openings, []);
});

test("keeps affordance order and an object without affordances has none", () => {
  const placed = prepareHumanObjectApertures({
    affordances: [
      affordance("b", "aperture", { x: 1, y: 0, z: 0 }, IDENTITY, { width: 1, height: 1 }),
      affordance("a", "aperture", { x: -1, y: 0, z: 0 }, IDENTITY, { width: 1, height: 1 }),
    ],
  })({ at: { x: 0, y: 0, z: 0 }, yaw: 0 });
  assert.deepEqual(placed.map(({ id }) => id), ["b", "a"]);
  assert.deepEqual(prepareHumanObjectApertures({})({ at: { x: 0, y: 0, z: 0 }, yaw: 0 }), []);
});
