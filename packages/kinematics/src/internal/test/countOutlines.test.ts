import { AutoMoviePhysicsBalance } from "@automovie/physics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { countOutlines } from "./countOutlines";

const UP = { x: 0, y: 1, z: 0 };

/** Two level squares at two heights. */
const PROPS: AutoMoviePhysicsBalance.ISupportRegionProps = {
  contacts: [0, 0.45].flatMap((y) => [-0.15, 0.15].flatMap((x) => [-0.15, 0.15].map((z) => ({
    point: { x: x + y, y, z }, normal: UP, friction: 0.8, pull: 0,
  })))),
  tolerance: 1e-3,
};

test("each read outline and region counts once, a region alone with proofs, and a distance not at all", (): void => {
  const outline = AutoMoviePhysicsBalance.prepareSupportOutline(PROPS);
  const region = AutoMoviePhysicsBalance.prepareSupportRegion(PROPS);
  const distance = AutoMoviePhysicsBalance.prepareSupportDistance(PROPS);
  assert.deepEqual(countOutlines(() => AutoMoviePhysicsBalance.prepareSupportOutline(PROPS) && null), { value: null, outlines: 0, proved: 0 });
  for (const force of [{ x: 0, y: 700, z: 0 }, { x: 90, y: 700, z: -40 }]) {
    const drawn = countOutlines(() => outline(force));
    assert.equal(drawn.value.success, true);
    assert.deepEqual([drawn.outlines, drawn.proved], [1, 0]);
    const proved = countOutlines(() => region(force));
    assert.equal(proved.value.success, true);
    assert.deepEqual([proved.outlines, proved.proved], [1, 1]);
    const away = countOutlines(() => distance(force, 0, { x: 3, y: 0.8, z: 0 }));
    assert.equal(away.value.success, true);
    assert.deepEqual([away.outlines, away.proved], [0, 0]);
  }
});
