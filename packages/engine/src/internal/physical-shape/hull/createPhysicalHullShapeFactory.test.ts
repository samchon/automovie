import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { createPhysicalHullShapeFactory } from "./createPhysicalHullShapeFactory";

function cube(): IAutoMovieVector3[] {
  const points: IAutoMovieVector3[] = [];
  for (const x of [-0.5, 0.5]) for (const y of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) points.push({ x, y, z });
  return points;
}

describe("createPhysicalHullShapeFactory", () => {
  it("places a hull at its offset a() - b()", () => {
    const factory = createPhysicalHullShapeFactory();
    assert.deepEqual(factory.offset(() => ({ x: 3, y: 2, z: 1 }), () => ({ x: 1, y: 1, z: 1 })), { x: 2, y: 1, z: 0 });
  });

  it("shares one identity rotation across its shapes and builds each hull from its points", () => {
    const factory = createPhysicalHullShapeFactory();
    assert.deepEqual(factory.rotation, { x: 0, y: 0, z: 0, w: 1 });
    const points = cube();
    const a = factory.shape("a", "wood", { x: 0, y: 1, z: 0 }, points);
    const b = factory.shape("b", "steel", { x: 2, y: 0, z: 0 }, cube());
    assert.equal(a.transform.rotation, factory.rotation);
    assert.equal(b.transform.rotation, factory.rotation);
    assert.equal(a.kind, "hull");
    if (a.kind !== "hull") return;
    assert.equal(a.points, points);
    // A cube's hull has its six square faces and eight vertices.
    assert.equal(a.hull!.faces.length, 6);
    assert.equal(a.hull!.vertices.length, 8);
    assert.deepEqual([a.id, a.material, a.transform.position], ["a", "wood", { x: 0, y: 1, z: 0 }]);
  });

  it("opens independent rotations per factory", () => {
    assert.notEqual(createPhysicalHullShapeFactory().rotation, createPhysicalHullShapeFactory().rotation);
  });
});
