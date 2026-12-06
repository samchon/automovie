import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAxis } from "./IAxis";
import type { ICenterPath } from "./ICenterPath";
import { prepareAxis } from "./prepareAxis";
import { vector } from "./vector";

const INTERVAL = { start: 0, end: 1 };
const POINT = vector({ x: 1, y: 2, z: 3 });

describe("prepareAxis", () => {
  test("degenerates a point path to a zero-length axis at its point", () => {
    const read = prepareAxis({ interval: INTERVAL, at: (t: number) => (t <= 1 ? POINT : undefined) });
    assert.deepEqual(read(0.5), { start: POINT, end: POINT });
  });

  test("reads no axis where the path has no point", () => {
    const read = prepareAxis({ interval: INTERVAL, at: () => undefined });
    assert.equal(read(0.5), undefined);
  });

  test("uses a path's own axis reader as is", () => {
    const own = (): IAxis => ({ start: POINT, end: vector({ x: 1, y: 2, z: 4 }) });
    const path: ICenterPath = { interval: INTERVAL, at: () => POINT, axis: own };
    assert.equal(prepareAxis(path), own);
  });
});
