import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { signatureBonesReader } from "../../../../../tooling/test-runner/src/support/motions/signatureBonesReader";
import { prepareHumanSignatureFlexion } from "./prepareHumanSignatureFlexion";

test("prepareHumanSignatureFlexion measures the middle joint from one resolution per second", () => {
  const reads: number[] = [];
  const reader = signatureBonesReader(
    {
      leftUpperArm: () => ({ x: 0, y: 0, z: 0 }),
      leftLowerArm: () => ({ x: 0, y: -1, z: 0 }),
      // The forearm swings from straight down (t = 0) to horizontal (t = 1).
      leftHand: (t) => ({ x: 0, y: -1 - Math.cos((t * Math.PI) / 2), z: Math.sin((t * Math.PI) / 2) }),
    },
    1,
    reads,
  );
  const flexion = prepareHumanSignatureFlexion(reader, "leftUpperArm", "leftLowerArm", "leftHand");
  assert.ok(Math.abs(flexion(0)) < 1e-9);
  assert.ok(Math.abs(flexion(1) - 90) < 1e-9);
  assert.ok(Math.abs(flexion(0.5) - 45) < 1e-9);
  assert.deepEqual(reads, [0, 1, 0.5]);
});
