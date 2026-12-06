import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieModelPart } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { endEquineBar } from "./endEquineBar";

describe("endEquineBar", (): void => {
  test("lies half the height along the bar's turned +Y from its centre", (): void => {
    const part: IAutoMovieModelPart = {
      id: "pastern",
      name: null,
      geometry: { type: "primitive", shape: { type: "cylinder", radius: 0.02, height: 0.2 } },
      material: null,
      attachedBone: null,
      transform: {
        translation: { x: 0, y: 0.3, z: 0.1 },
        // A half turn about +Z points the bar's +Y down.
        rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(180),
        scale: { x: 1, y: 1, z: 1 },
      },
    };
    assert.ok(vclose(endEquineBar(part), { x: 0, y: 0.2, z: 0.1 }, 1e-12));
  });
});
