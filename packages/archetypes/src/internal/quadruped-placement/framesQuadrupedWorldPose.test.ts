import type { IAutoMovieQuaternion, IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { framesQuadrupedWorldPose } from "./framesQuadrupedWorldPose";

const UNIT = { x: 1, y: 1, z: 1 };
const STILL = { x: 0, y: 0, z: 0, w: 1 };
// A quarter turn about +Y (+X to -Z) and one about +X (+Y to +Z).
const ABOUT_Y = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
const ABOUT_X = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

function posed(
  frames: readonly (IAutoMovieTransform | undefined)[],
  place: number,
): IAutoMovieTransform {
  const frame: IAutoMovieTransform | undefined = frames[place];
  assert.ok(frame !== undefined, `place ${place} is posed`);
  return frame;
}

describe("framesQuadrupedWorldPose", (): void => {
  test("lays the trunk in the placement's model space and chains each bone from its parent", (): void => {
    // Skeleton places: trunk 0, neck 2, head 8.
    const local: (IAutoMovieQuaternion | undefined)[] = [];
    local[2] = ABOUT_X;
    local[8] = STILL;
    const frames = framesQuadrupedWorldPose(
      [
        { bone: "trunk", parent: null, attachment: { x: 0, y: 0, z: 0 } },
        { bone: "neck", parent: "trunk", attachment: { x: 0, y: 0, z: 1 } },
        { bone: "head", parent: "neck", attachment: { x: 0, y: 0.5, z: 0 } },
      ],
      { root: { translation: { x: 10, y: 1, z: 0 }, rotation: ABOUT_Y, scale: UNIT }, local },
      { translation: { x: 10, y: 0, z: 0 }, rotation: ABOUT_Y, scale: UNIT },
    );
    const trunk: IAutoMovieTransform = posed(frames, 0);
    near(trunk.translation.x, 0);
    near(trunk.translation.y, 1);
    near(trunk.translation.z, 0);
    near(Math.abs(trunk.rotation.w), 1);
    const neck: IAutoMovieTransform = posed(frames, 2);
    near(neck.translation.x, 0);
    near(neck.translation.y, 1);
    near(neck.translation.z, 1);
    near(Math.abs(neck.rotation.x), Math.SQRT1_2);
    near(Math.abs(neck.rotation.w), Math.SQRT1_2);
    // The neck's quarter turn about +X lays the head's +Y attachment along +Z.
    const head: IAutoMovieTransform = posed(frames, 8);
    near(head.translation.x, 0);
    near(head.translation.y, 1);
    near(head.translation.z, 1.5);
    assert.deepEqual(head.scale, UNIT);
    assert.equal(frames[1], undefined);
  });

  test("keeps the trunk's own scale and turns its offset into model space", (): void => {
    const frames = framesQuadrupedWorldPose(
      [{ bone: "trunk", parent: null, attachment: { x: 0, y: 0, z: 0 } }],
      { root: { translation: { x: 0, y: 0, z: -2 }, rotation: ABOUT_Y, scale: UNIT }, local: [] },
      { translation: { x: 0, y: 0, z: 0 }, rotation: ABOUT_Y, scale: UNIT },
    );
    // -Z in the world is +X in the placement's model space.
    const trunk: IAutoMovieTransform = posed(frames, 0);
    near(trunk.translation.x, 2);
    near(trunk.translation.z, 0);
    assert.deepEqual(trunk.scale, UNIT);
  });
});
