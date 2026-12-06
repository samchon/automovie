import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { triple } from "./triple";

describe("triple", () => {
  test("reads flexion, abduction and twist in that order", () => {
    assert.deepEqual(
      triple({ bone: "leftUpperArm", flexion: 10, abduction: -20, twist: 30 }),
      [10, -20, 30],
    );
  });

  test("reads an unrecorded joint as the neutral triple", () => {
    assert.deepEqual(triple(undefined), [0, 0, 0]);
  });
});
