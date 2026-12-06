import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareSeated } from "./prepareSeated";

const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: AutoMovieEngineQuaternion.identity(),
};

/** One segment of the given boxes, centred at the offsets. */
function segment(...boxes: (readonly [IAutoMovieVector3, IAutoMovieVector3])[]): IAutoMovieMotionHumanColliders.ISegment {
  return {
    bone: "head",
    offset: { x: 0, y: 0, z: 0 },
    rotation: AutoMovieEngineQuaternion.identity(),
    shapes: boxes.map(([centre, halfExtents], i) => ({
      id: `box${i}`,
      material: "skin",
      kind: "box",
      halfExtents,
      transform: { position: centre, rotation: AutoMovieEngineQuaternion.identity() },
    })),
  };
}

function near(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9 && Math.abs(a.z - b.z) < 1e-9;
}

describe("prepareSeated", () => {
  test("turns a tilted normal on a box face onto the face's own plane", () => {
    const seated = prepareSeated(segment([{ x: 0, y: 0, z: 0 }, { x: 0.1, y: 0.2, z: 0.3 }]));
    const tilted: IAutoMovieVector3 = { x: Math.cos(0.2), y: Math.sin(0.2), z: 0 };
    const rested: IAutoMovieVector3 = seated({ point: { x: 0.1, y: 0.05, z: 0 }, normal: tilted }, IDENTITY, tilted);
    assert.ok(near(rested, { x: 1, y: 0, z: 0 }), JSON.stringify(rested));
  });

  test("keeps the region's own normal on a segment with no shape", () => {
    const normal: IAutoMovieVector3 = { x: 0, y: 0.6, z: 0.8 };
    assert.equal(prepareSeated(segment())({ point: { x: 0, y: 0, z: 0 }, normal }, IDENTITY, normal), normal);
  });

  test("keeps the region's own normal where the face's plane would cut another shape of the segment", () => {
    // A second box reaches past the first box's +x face, so that plane does not rest on the segment.
    const seated = prepareSeated(segment(
      [{ x: 0, y: 0, z: 0 }, { x: 0.1, y: 0.2, z: 0.3 }],
      [{ x: 0.2, y: 0.5, z: 0 }, { x: 0.2, y: 0.1, z: 0.1 }],
    ));
    const tilted: IAutoMovieVector3 = { x: Math.cos(0.2), y: Math.sin(0.2), z: 0 };
    const rested: IAutoMovieVector3 = seated({ point: { x: 0.1, y: 0.05, z: 0 }, normal: tilted }, IDENTITY, tilted);
    assert.equal(rested, tilted);
  });
});
