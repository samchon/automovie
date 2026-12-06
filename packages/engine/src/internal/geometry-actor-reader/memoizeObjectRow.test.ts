import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { memoizeObjectRow } from "./memoizeObjectRow";

describe("memoizeObjectRow", (): void => {
  test("reads the row of its time once and shares it", (): void => {
    const times: number[] = [];
    const row: (number[] | undefined)[] = [[1, 2, 3], undefined];
    const read = memoizeObjectRow((t: number) => {
      times.push(t);
      return row;
    }, 0.5);
    assert.deepEqual(times, []);
    assert.equal(read(0.5), row);
    assert.equal(read(0.5), row);
    assert.deepEqual(times, [0.5]);
  });
});
