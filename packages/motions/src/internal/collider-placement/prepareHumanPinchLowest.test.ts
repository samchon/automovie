import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { HumanPinchShapeSpan } from "./HumanPinchShapeSpan";
import type { IHumanColliderPlacementPlaced } from "./IHumanColliderPlacementPlaced";
import { prepareHumanPinchLowest } from "./prepareHumanPinchLowest";

describe("prepareHumanPinchLowest", () => {
  // Each span reports its extent along the direction as [low, high]; the lowest reads only the low end.
  const span = (low: number): HumanPinchShapeSpan =>
    ((_pose: unknown, along: IAutoMovieVector3) => [low + along.y, low + along.y + 1]) as unknown as HumanPinchShapeSpan;
  const placed = (lows: number[]): IHumanColliderPlacementPlaced<HumanPinchShapeSpan[]> =>
    ({ pose: {}, prepared: lows.map(span) }) as unknown as IHumanColliderPlacementPlaced<HumanPinchShapeSpan[]>;

  test("reads the lowest span of every placed collider, relative to the middle", () => {
    const lowest = prepareHumanPinchLowest([placed([0.3, 0.1]), placed([0.2])], { x: 0, y: 0.05, z: 0 });
    assert.equal(lowest({ x: 0, y: 1, z: 0 }), 0.1 + 1 - 0.05);
    assert.equal(lowest({ x: 1, y: 0, z: 0 }), 0.1);
  });

  test("finds no floor among no colliders", () => {
    assert.equal(prepareHumanPinchLowest([], { x: 0, y: 0, z: 0 })({ x: 0, y: 1, z: 0 }), Infinity);
  });
});
