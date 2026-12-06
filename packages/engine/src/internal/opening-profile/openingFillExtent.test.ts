import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { openingFillExtent } from "./openingFillExtent";

void test("reads width from the wider plan axis and height from y", (): void => {
  // A fill turned along z: its x span is the depth, its z span the width.
  const corners = [
    { x: 0, y: 0, z: 0 },
    { x: 0.05, y: 2.1, z: 0.9000001 },
  ];
  assert.deepEqual(openingFillExtent(corners), { width: 0.9, height: 2.1 });
  assert.deepEqual(
    openingFillExtent([
      { x: -0.6, y: 0.9, z: 0 },
      { x: 0.6, y: 2.1, z: 0.04 },
    ]),
    { width: 1.2, height: 1.2 },
  );
});
