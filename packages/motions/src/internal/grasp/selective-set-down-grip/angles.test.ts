import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { angles } from "./angles";
import { joints } from "./joints";

test("reads clinical angles from joint poses, absent axes as zero", () => {
  assert.deepEqual(
    angles([
      { bone: "leftIndexProximal", flexion: 30, abduction: -5, twist: 2 },
      { bone: "leftThumbDistal", flexion: 10 },
    ] as never),
    { leftIndexProximal: [30, -5, 2], leftThumbDistal: [10, 0, 0] },
  );
});

test("inverts joints: angles(joints(shape)) is the shape", () => {
  const shape = { leftIndexProximal: [30, -5, 2] as const, leftMiddleDistal: [0, 0, 0] as const };
  assert.deepEqual(angles(joints(shape)), shape);
});
