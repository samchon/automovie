import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieIngestExternalModel } from "../../index";
import { isExternalModelProfile } from "./externalModelProfiles";

test("recognizes only exact profile literals and exposes a frozen ordered inventory", (): void => {
  const profiles: readonly string[] = [
    "gltf-static-v1",
    "gltf-humanoid-v1",
    "gltf-motion-v1",
    "vrm-humanoid-v1",
  ];
  assert.deepEqual(AutoMovieIngestExternalModel.profiles, profiles);
  assert.ok(Object.isFrozen(AutoMovieIngestExternalModel.profiles));
  for (const profile of profiles) {
    assert.ok(isExternalModelProfile(profile));
    assert.ok(AutoMovieIngestExternalModel.isProfile(profile));
  }
  for (const value of [null, 1, "toString", "GLTF-MOTION-V1", "gltf-motion-v1 "])
    assert.equal(isExternalModelProfile(value), false);
});
