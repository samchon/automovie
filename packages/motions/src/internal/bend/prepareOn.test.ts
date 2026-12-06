import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieResolvedBone } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareOn } from "./prepareOn";

describe("prepareOn", () => {
  const h: number = Math.SQRT1_2;
  const bone = { worldPosition: { x: 0.2, y: 1.3, z: -0.1 }, worldRotation: { x: 0, y: h, z: 0, w: h } } as IAutoMovieResolvedBone;

  test("offsets a frame on the named link", () => {
    const target = prepareOn("chest", bone)({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 0, w: 1 });
    assert.equal(target.type, "offset");
    assert.deepEqual(target.type === "offset" ? target.of : undefined, { type: "link", link: "chest" });
  });

  test("gives back the world point and rotation when composed with the link", () => {
    const point = { x: 0.5, y: 1.1, z: 0.3 };
    const rotation = AutoMovieEngineQuaternion.normalize({ x: 0.1, y: -0.2, z: 0.3, w: 0.9 });
    const target = prepareOn("chest", bone)(point, rotation);
    assert.ok(target.type === "offset");
    const world = AutoMovieEngineVector3.add(bone.worldPosition, AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, target.transform.position));
    assert.ok(vclose(world, point, 1e-12));
    const turned = AutoMovieEngineQuaternion.multiply(bone.worldRotation, target.transform.rotation);
    assert.ok(Math.abs(Math.abs(AutoMovieEngineQuaternion.dot(turned, rotation)) - 1) < 1e-12);
  });
});
