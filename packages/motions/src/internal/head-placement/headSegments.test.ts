import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { headSegments } from "./headSegments";

describe("headSegments", () => {
  const segment = (bone: string, shapes: number): IAutoMovieMotionHumanColliders.ISegment =>
    ({ bone, shapes: new Array(shapes).fill({ type: "sphere", radius: 0.1 }) }) as unknown as IAutoMovieMotionHumanColliders.ISegment;

  test("keeps the head's segments in their order", () => {
    const first = segment("head", 1);
    const second = segment("head", 2);
    const colliders = { segments: [segment("neck", 1), first, segment("chest", 3), second] } as unknown as IAutoMovieMotionHumanColliders.INeutral;
    const kept = headSegments(colliders);
    assert.equal(kept.length, 2);
    assert.equal(kept[0], first);
    assert.equal(kept[1], second);
  });

  test("keeps none for a body without a head collider", () => {
    assert.deepEqual(headSegments({ segments: [segment("neck", 1)] } as unknown as IAutoMovieMotionHumanColliders.INeutral), []);
  });
});
