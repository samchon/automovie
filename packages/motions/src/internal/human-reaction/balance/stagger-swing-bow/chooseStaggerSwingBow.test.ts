import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { chooseStaggerSwingBow } from "./chooseStaggerSwingBow";

test("bows toward the side with the smaller clearing need", () => {
  assert.equal(chooseStaggerSwingBow(0.2, 0.5, 1), 0.2);
  assert.equal(chooseStaggerSwingBow(0.5, 0.2, 1), -0.2);
});

test("prefers the positive side on a tie and caps the bow at the widest", () => {
  assert.equal(chooseStaggerSwingBow(0.4, 0.4, 1), 0.4);
  assert.equal(chooseStaggerSwingBow(0.5, 0.5, 0.3), 0.3);
  assert.equal(chooseStaggerSwingBow(0.9, 0.6, 0.3), -0.3);
});

test("needs no bow when either side is already clear", () => {
  for (const [plus, minus] of [
    [0, 0.5],
    [0.5, 0],
    [-0.1, 0.5],
    [0.5, -0.1],
  ] as const)
    assert.equal(chooseStaggerSwingBow(plus, minus, 1), 0, `${plus}, ${minus}`);
});
