import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { positive } from "./positive";

const sink = () => { const pushed: unknown[][] = []; return { pushed, out: { push: (...args: unknown[]): void => void pushed.push(args) } }; };

test("refuses zero and negatives with the label and value", () => {
  const { pushed, out } = sink();
  positive(0, "p", "width", out);
  positive(-2, "q", "depth", out);
  assert.deepEqual(pushed, [
    ["range", "p", "width must be > 0, but was 0", 0],
    ["range", "q", "depth must be > 0, but was -2", -2],
  ]);
});

test("passes any positive value", () => {
  const { pushed, out } = sink();
  positive(Number.MIN_VALUE, "p", "width", out);
  assert.deepEqual(pushed, []);
});
