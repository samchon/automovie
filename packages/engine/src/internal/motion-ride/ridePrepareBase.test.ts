import type { IAutoMovieMotionFrameSample } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { ridePrepareBase } from "./ridePrepareBase";

describe("ridePrepareBase", () => {
  const yaw = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
  const site = (acceleration: { x: number; y: number; z: number }): IAutoMovieMotionFrameSample => ({
    transform: { position: { x: 1, y: 2, z: 3 }, rotation: yaw },
    velocity: { x: 0, y: 0, z: 0 },
    angularVelocity: { x: 0, y: 0, z: 0 },
    acceleration,
  });

  test("carries the offset in the site frame", () => {
    const offset = { position: { x: 1, y: 0.5, z: 0 }, rotation: yaw };
    const read = ridePrepareBase({ offset, share: 0, gravity: 9.8 });
    offset.position.x = 100;
    const result = read(site({ x: 0, y: 0, z: 0 }));
    // A quarter turn about +Y takes +X to −Z.
    assert.ok(vclose(result.root.position, { x: 1, y: 2.5, z: 2 }, 1e-15));
    assert.ok(qclose(result.root.rotation, { x: 0, y: 1, z: 0, w: 0 }, 1e-15));
    assert.equal(result.angle, 0);
  });

  test("balances against the site's acceleration", () => {
    const read = ridePrepareBase({ offset: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, share: 1, gravity: 9.8 });
    assert.ok(nclose(read(site({ x: 9.8, y: 0, z: 0 })).angle, 45, 1e-13));
  });
});
