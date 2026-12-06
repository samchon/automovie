import { AutoMovieEngineSpace } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareTerrainRimDistance } from "./prepareTerrainRimDistance";

test("measures a plan point's clearance to the ring's nearest edge, the closing edge included", (): void => {
  const rim = prepareTerrainRimDistance(
    AutoMovieEngineSpace.footprintRing([
      { x: 0, y: 0, z: 0 },
      { x: 10, y: 0, z: 0 },
      { x: 10, y: 0, z: 6 },
      { x: 0, y: 0, z: 6 },
    ]),
  );
  assert.equal(rim({ x: 5, y: 9, z: 2 }), 2);
  assert.equal(rim({ x: 1.5, y: 0, z: 3 }), 1.5);
  assert.equal(rim({ x: 13, y: 0, z: 10 }), 5);
});
