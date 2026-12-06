import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanArmTrajectoryProbeBox } from "./humanArmTrajectoryProbeBox";

const PLACED = {
  probes: [
    [{ x: 0, y: 0, z: 0 }, 0.5],
    [{ x: 2, y: -1, z: 1 }, 0.25],
    [{ x: 10, y: 10, z: 10 }, 1],
  ] as const,
};

test("bounds the chosen probes' balls and no other probe", () => {
  // Ball 0 spans [-0.5, 0.5] on each axis; ball 1 spans x [1.75, 2.25],
  // y [-1.25, -0.75], z [0.75, 1.25]; ball 2 is not chosen.
  assert.deepEqual(humanArmTrajectoryProbeBox(PLACED, [0, 1]), {
    min: { x: -0.5, y: -1.25, z: -0.5 },
    max: { x: 2.25, y: 0.5, z: 1.25 },
  });
});

test("is empty for no probes", () => {
  assert.deepEqual(humanArmTrajectoryProbeBox(PLACED, []), {
    min: { x: Infinity, y: Infinity, z: Infinity },
    max: { x: -Infinity, y: -Infinity, z: -Infinity },
  });
});
