import type { IAutoMovieServiceNode } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { serviceMaintenanceBounds } from "./serviceMaintenanceBounds";

void test("offsets the maintenance box by the node position", (): void => {
  const node = {
    position: { x: 1, y: 2, z: 3 },
    maintenance: { min: { x: -1, y: 0, z: -0.5 }, max: { x: 1, y: 2, z: 0.5 } },
  } as unknown as IAutoMovieServiceNode;
  assert.deepEqual(serviceMaintenanceBounds(node), { min: { x: 0, y: 2, z: 2.5 }, max: { x: 2, y: 4, z: 3.5 } });
});

void test("returns null without a maintenance envelope", (): void => {
  assert.equal(serviceMaintenanceBounds({ position: { x: 0, y: 0, z: 0 }, maintenance: null } as unknown as IAutoMovieServiceNode), null);
});
