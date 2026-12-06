import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { obstructionFurnishingRect } from "./obstructionFurnishingRect";

const blocked = new Map([
  ["bed", { minX: 0, maxX: 2, minZ: 0, maxZ: 2 }],
  ["desk", { minX: 1, maxX: 3, minZ: 1, maxZ: 3 }],
]);

test("names the first blocked rectangle a box enters, in blocking order", (): void => {
  assert.equal(obstructionFurnishingRect({ minX: 1.5, maxX: 2.5, minZ: 1.5, maxZ: 2.5 }, blocked), "bed");
  assert.equal(obstructionFurnishingRect({ minX: 2.5, maxX: 3, minZ: 2.5, maxZ: 3 }, blocked), "desk");
});

test("names nothing for a clear box or one touching an edge", (): void => {
  assert.equal(obstructionFurnishingRect({ minX: 3, maxX: 4, minZ: 0, maxZ: 1 }, blocked), undefined);
  assert.equal(obstructionFurnishingRect({ minX: 5, maxX: 6, minZ: 5, maxZ: 6 }, new Map()), undefined);
});
