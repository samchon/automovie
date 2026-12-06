import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IWelded } from "./IWelded";
import { compareWeldedPoints } from "./compareWeldedPoints";

function welded(x: number, y: number, z: number): IWelded {
  return { point: { x, y, z }, key: `${x},${y},${z}`, x, y, z };
}

void test("orders welded points by grid x, then y, then z", (): void => {
  const points: IWelded[] = [welded(1, 0, 0), welded(0, 1, 1), welded(0, 1, 0), welded(0, 0, 9)];
  assert.deepEqual(
    points.sort(compareWeldedPoints).map((point: IWelded): string => point.key),
    ["0,0,9", "0,1,0", "0,1,1", "1,0,0"],
  );
  assert.equal(compareWeldedPoints(welded(2, 3, 4), welded(2, 3, 4)), 0);
});
