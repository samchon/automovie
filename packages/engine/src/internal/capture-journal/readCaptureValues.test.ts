import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readCaptureValues } from "./readCaptureValues";

void test("keeps the original array until a reader changes an admitted item", () => {
  const input = [{ id: 1 }, { id: 2 }, { id: 3 }];
  assert.strictEqual(readCaptureValues(input, (_value, index) => input[index]!), input);
  const replacement = { id: 20 };
  const changed = readCaptureValues(input, (_value, index) => index === 1 ? replacement : input[index]!);
  assert.notStrictEqual(changed, input);
  assert.deepEqual(changed, [{ id: 1 }, { id: 20 }, { id: 3 }]);
  assert.strictEqual(changed?.[0], input[0]);
  assert.strictEqual(changed?.[1], replacement);
  assert.strictEqual(changed?.[2], input[2]);
  assert.deepEqual(input.map((item) => item.id), [1, 2, 3]);
});

void test("refuses the entire result on the first rejected stored item", () => {
  const seen: unknown[] = [];
  const result = readCaptureValues([1, "invalid", 3], (item) => {
    seen.push(item);
    return typeof item === "number" ? item : null;
  });
  assert.equal(result, null);
  assert.deepEqual(seen, [1, "invalid"]);
  assert.equal(readCaptureValues({}, () => assert.fail("Nonarrays are not visited")), null);
});
