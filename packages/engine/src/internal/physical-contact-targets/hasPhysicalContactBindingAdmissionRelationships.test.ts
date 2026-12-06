import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { PhysicalContactBindingAdmissionTarget } from "./PhysicalContactBindingAdmissionTarget";
import { hasPhysicalContactBindingAdmissionRelationships } from "./hasPhysicalContactBindingAdmissionRelationships";

describe("hasPhysicalContactBindingAdmissionRelationships", () => {
  const target = (fields: object): PhysicalContactBindingAdmissionTarget =>
    fields as unknown as PhysicalContactBindingAdmissionTarget;

  test("finds a binding or a point bound", () => {
    assert.equal(hasPhysicalContactBindingAdmissionRelationships(target({ bindings: [{}] })), true);
    assert.equal(hasPhysicalContactBindingAdmissionRelationships(target({ pointBounds: [{}] })), true);
  });

  test("finds none in absent or empty lists", () => {
    assert.equal(hasPhysicalContactBindingAdmissionRelationships(target({})), false);
    assert.equal(hasPhysicalContactBindingAdmissionRelationships(target({ bindings: [], pointBounds: [] })), false);
  });
});
