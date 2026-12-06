import type { IAutoMovieModelPart, IAutoMoviePrimitiveShape, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { endpointEquineLunge } from "./endpointEquineLunge";

function part(id: string, shape: IAutoMoviePrimitiveShape, translation: IAutoMovieVector3): IAutoMovieModelPart {
  return {
    id,
    name: null,
    geometry: { type: "primitive", shape },
    material: null,
    attachedBone: null,
    // A half turn about +Z hangs the bar's +Y straight down.
    transform: { translation, rotation: { x: 0, y: 0, z: 1, w: 0 }, scale: { x: 1, y: 1, z: 1 } },
  };
}

describe("endpointEquineLunge", (): void => {
  test("reaches the far end of the limb's last bar", (): void => {
    const parts: readonly IAutoMovieModelPart[] = [
      part("leftForeCannon", { type: "capsule", radius: 0.03, height: 0.3 }, { x: 0.2, y: 0.4, z: 0.5 }),
      part("leftForePastern", { type: "cylinder", radius: 0.03, height: 0.12 }, { x: 0.2, y: 0.12, z: 0.52 }),
    ];
    assert.ok(vclose(endpointEquineLunge(parts, "leftFore"), { x: 0.2, y: 0.06, z: 0.52 }, 1e-12));
  });

  test("refuses a terminal part that is not a bar", (): void => {
    assert.throws(() => endpointEquineLunge([part("rightHindPastern", { type: "sphere", radius: 0.05 }, { x: 0, y: 0, z: 0 })], "rightHind"), Error);
  });
});
