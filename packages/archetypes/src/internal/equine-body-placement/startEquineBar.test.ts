import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieModelPart, IAutoMovieQuaternion } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { endEquineBar } from "./endEquineBar";
import { startEquineBar } from "./startEquineBar";

function bar(rotation: IAutoMovieQuaternion): IAutoMovieModelPart {
  return {
    id: "cannon",
    name: null,
    geometry: { type: "primitive", shape: { type: "capsule", radius: 0.03, height: 0.5 } },
    material: null,
    attachedBone: null,
    transform: { translation: { x: 1, y: 2, z: 3 }, rotation, scale: { x: 1, y: 1, z: 1 } },
  };
}

describe("startEquineBar", (): void => {
  test("lies half the height below an upright bar's centre", (): void => {
    assert.ok(vclose(startEquineBar(bar(AutoMovieEngineQuaternion.identity())), { x: 1, y: 1.75, z: 3 }, 1e-15));
  });

  test("pairs with the end about the centre, a height apart, at any turn", (): void => {
    const part: IAutoMovieModelPart = bar(
      AutoMovieEngineQuaternion.prepareAxisAngle(AutoMovieEngineVector3.normalize({ x: 1, y: 2, z: -1 }))(37),
    );
    const start = startEquineBar(part);
    const end = endEquineBar(part);
    assert.ok(vclose(AutoMovieEngineVector3.scale(AutoMovieEngineVector3.add(start, end), 0.5), { x: 1, y: 2, z: 3 }, 1e-12));
    assert.ok(nclose(AutoMovieEngineVector3.distance(start, end), 0.5, 1e-12));
  });
});
