import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanLidBoundaries } from "./prepareHumanLidBoundaries";

test("the edges of the lids are recovered at the first read, and once for all readers", (): void => {
  let recovered: number = 0;
  const read: ReturnType<typeof prepareHumanLidBoundaries> = prepareHumanLidBoundaries({
    bodyMesh: {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null, uvs: null, skin: null,
      get indices(): number[] {
        ++recovered;
        return [0, 1, 2];
      },
    },
    coordinates: new Float64Array(9),
    owners: ["trunk"],
  });
  assert.equal(recovered, 0);
  const first: ReturnType<typeof read> = read();
  assert.equal(first.margins.size, 0);
  assert.equal(read(), first);
  assert.equal(recovered, 1);
});
