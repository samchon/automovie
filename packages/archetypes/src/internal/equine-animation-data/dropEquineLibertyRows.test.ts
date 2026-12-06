import type { IAutoMovieModelPart } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { dropEquineLibertyRows } from "./dropEquineLibertyRows";

describe("dropEquineLibertyRows", (): void => {
  const bar = (type: "cylinder" | "capsule"): IAutoMovieModelPart => ({
    id: "cannon",
    name: null,
    geometry: { type: "primitive", shape: { type, radius: 0.03, height: 0.25 } },
    material: null,
    attachedBone: null,
    transform: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
  });

  test("drops a cylinder's rim by its radius times the axis's horizontal share", (): void => {
    assert.equal(dropEquineLibertyRows(bar("cylinder"), { x: 0, y: -1, z: 0 }), 0);
    assert.ok(Math.abs(dropEquineLibertyRows(bar("cylinder"), { x: 0, y: 0, z: 1 }) - 0.03) <= 1e-15);
    // A 3-4-5 axis: horizontal share 0.6.
    assert.ok(Math.abs(dropEquineLibertyRows(bar("cylinder"), { x: 0.6, y: -0.8, z: 0 }) - 0.018) <= 1e-15);
  });

  test("drops a capsule's round end by its whole radius in any direction", (): void => {
    assert.equal(dropEquineLibertyRows(bar("capsule"), { x: 0, y: -1, z: 0 }), 0.03);
    assert.equal(dropEquineLibertyRows(bar("capsule"), { x: 0, y: 0, z: 1 }), 0.03);
  });

  test("drops a part that is not a bar by nothing", (): void => {
    const box: IAutoMovieModelPart = { ...bar("cylinder"), geometry: { type: "primitive", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } } };
    assert.equal(dropEquineLibertyRows(box, { x: 0, y: 0, z: 1 }), 0);
  });
});
