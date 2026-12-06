import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IBuiltRouteFloor } from "../built-route-floor/IBuiltRouteFloor";
import type { ILaterFloor } from "./ILaterFloor";
import { earliest } from "./earliest";

const floor = (low: number, high: number): IBuiltRouteFloor =>
  ({
    placeOuter: (x: number) => (x < low || x > high ? "outside" : "inside"),
    cuts: [],
  }) as unknown as IBuiltRouteFloor;

const LATER: ILaterFloor[] = [
  { floor: floor(0, 10), availableFrom: 5 },
  { floor: floor(0, 4), availableFrom: 3 },
  { floor: floor(0, 4), availableFrom: 3 },
  { floor: floor(20, 30), availableFrom: 1 },
];

void test("picks the first-opening floor holding the point, the earlier entry on a tie", (): void => {
  assert.equal(earliest(LATER, { x: 2, y: 0, z: 0 }), LATER[1]);
  assert.equal(earliest(LATER, { x: 8, y: 0, z: 0 }), LATER[0]);
});

void test("returns null when no later floor holds the point", (): void => {
  assert.equal(earliest(LATER, { x: 15, y: 0, z: 0 }), null);
});
