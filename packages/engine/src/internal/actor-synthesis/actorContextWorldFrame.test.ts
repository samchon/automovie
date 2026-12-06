import type { IAutoMovieActorContext } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { actorContextWorldFrame } from "./actorContextWorldFrame";

describe("actorContextWorldFrame", (): void => {
  test("turns about +Y by the heading: q = (0, sin θ/2, 0, cos θ/2)", (): void => {
    const position = { x: 1, y: 0, z: 2 };
    const frame = actorContextWorldFrame({ position, facingDeg: 90 } as IAutoMovieActorContext);
    assert.equal(frame.position, position);
    assert.equal(frame.facingDeg, 90);
    const half: number = Math.SQRT1_2;
    assert.ok(Math.abs(frame.rotation.x) < 1e-15 && Math.abs(frame.rotation.z) < 1e-15);
    assert.ok(Math.abs(frame.rotation.y - half) < 1e-15 && Math.abs(frame.rotation.w - half) < 1e-15);
  });

  test("a zero heading is the identity rotation", (): void => {
    const frame = actorContextWorldFrame({ position: { x: 0, y: 0, z: 0 }, facingDeg: 0 } as IAutoMovieActorContext);
    assert.deepEqual([frame.rotation.x, frame.rotation.y, frame.rotation.z, frame.rotation.w].map(Math.abs), [0, 0, 0, 1]);
  });
});
