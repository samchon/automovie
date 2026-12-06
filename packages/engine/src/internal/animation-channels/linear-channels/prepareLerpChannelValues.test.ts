import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { blendScalar } from "./blendScalar";
import { prepareLerpChannelValues } from "./prepareLerpChannelValues";

describe("prepareLerpChannelValues", () => {
  const max = Number.MAX_VALUE;
  const a = [0, 1, -max, 3];
  const b = [8, -1, max, 3];

  test("reads every channel as the one-shot blend does", () => {
    const read = prepareLerpChannelValues(a, b);
    for (const u of [0, 0.125, 0.5, 0.75, 1])
      assert.deepEqual(read(u), a.map((start, index) => blendScalar(start, b[index]!, u)), `${u}`);
  });

  test("returns a fresh array per read", () => {
    const read = prepareLerpChannelValues(a, b);
    const first = read(0.5);
    first[0] = 99;
    assert.deepEqual(read(0.5), [4, 0, 0, 3]);
  });
});
