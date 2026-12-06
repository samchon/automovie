import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { joints } from "./joints";

test("writes one joint pose per bone of a clinical shape, in its order", () => {
  assert.deepEqual(joints({ rightRingProximal: [12, 3, -1], rightRingDistal: [40, 0, 0] }), [
    { bone: "rightRingProximal", flexion: 12, abduction: 3, twist: -1 },
    { bone: "rightRingDistal", flexion: 40, abduction: 0, twist: 0 },
  ]);
  assert.deepEqual(joints({}), []);
});
