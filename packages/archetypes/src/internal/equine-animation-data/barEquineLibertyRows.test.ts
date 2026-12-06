import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieModelPart } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { barEquineLibertyRows } from "./barEquineLibertyRows";

describe("barEquineLibertyRows", (): void => {
  const part = (shape: IAutoMovieModelPart["geometry"]): IAutoMovieModelPart => ({
    id: "cannon",
    name: null,
    material: null,
    attachedBone: null,
    geometry: shape,
    transform: {
      translation: { x: 0.2, y: 0.5, z: 0.1 },
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90),
      scale: { x: 1, y: 1, z: 1 },
    },
  });

  test("returns a bar's two ends along its turned axis, the local -y end first", (): void => {
    // A quarter turn about +z carries local +y to world -x.
    const [first, second] = barEquineLibertyRows(part({ type: "primitive", shape: { type: "cylinder", radius: 0.03, height: 0.4 } }));
    assert.ok(first !== undefined && second !== undefined);
    assert.ok(AutoMovieEngineVector3.distance(first, { x: 0.4, y: 0.5, z: 0.1 }) <= 1e-12);
    assert.ok(AutoMovieEngineVector3.distance(second, { x: 0, y: 0.5, z: 0.1 }) <= 1e-12);
  });

  test("collapses a solid without a bar's height onto its centre", (): void => {
    const [first, second] = barEquineLibertyRows(part({ type: "primitive", shape: { type: "sphere", radius: 0.05 } }));
    assert.deepEqual(first, { x: 0.2, y: 0.5, z: 0.1 });
    assert.deepEqual(second, { x: 0.2, y: 0.5, z: 0.1 });
  });
});
