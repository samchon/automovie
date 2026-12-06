import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { IOverheadSweep } from "./IOverheadSweep";
import { clearsOverheadOriginSpan } from "./clearsOverheadOriginSpan";

test("certifies the rotating probe between two clear stop keys", (): void => {
  const sweep: IOverheadSweep = {
    radius: (pivot) => {
      assert.deepEqual(pivot, { x: 0, y: 0, z: 0 });
      return 1;
    },
    gap: ({ position, rotation }) => {
      // Rotate a one-metre +X probe about the vertical axis. The obstacle's
      // centre is the probe's unturned position, with a 5 cm radius.
      const x = position.x + 1 - 2 * rotation.y * rotation.y;
      const z = position.z - 2 * rotation.y * rotation.w;
      return Math.hypot(x - 1, position.y, z) - 0.05;
    },
  };
  const from = frame(-60, 0);
  const to = frame(60, 0);
  assert.ok(sweep.gap(from) > 0 && sweep.gap(to) > 0);
  assert.equal(clearsOverheadOriginSpan(from, to, sweep, 0), false);
  assert.equal(
    clearsOverheadOriginSpan(frame(-60, 0.2), frame(60, 0.2), sweep, 0),
    true,
  );
});

function frame(degrees: number, height: number): IAutoMovieRigidTransform {
  const half = (degrees * Math.PI) / 360;
  return {
    position: { x: 0, y: height, z: 0 },
    rotation: { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) },
  };
}
