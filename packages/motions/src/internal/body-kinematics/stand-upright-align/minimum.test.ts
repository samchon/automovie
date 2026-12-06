import { STAND_UPRIGHT_LOW } from "../../locomotion/STAND_UPRIGHT_LOW";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { minimum } from "./minimum";

test("locates a bracketed unimodal minimum within the alignment's step", () => {
  const at = minimum((a: number): number => (a - 0.2) ** 2, -1, 1);
  assert.ok(Math.abs(at - 0.2) <= STAND_UPRIGHT_LOW / 3);
});
