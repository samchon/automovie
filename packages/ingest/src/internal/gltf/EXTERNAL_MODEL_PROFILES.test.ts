import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { EXTERNAL_MODEL_PROFILES } from "./EXTERNAL_MODEL_PROFILES";

describe("EXTERNAL_MODEL_PROFILES", (): void => {
  test("lists the profile union once each in declaration order and is frozen", (): void => {
    assert.deepEqual(EXTERNAL_MODEL_PROFILES, ["gltf-static-v1", "gltf-humanoid-v1", "gltf-motion-v1", "vrm-humanoid-v1"]);
    assert.ok(Object.isFrozen(EXTERNAL_MODEL_PROFILES));
  });
});
