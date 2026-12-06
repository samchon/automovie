import type { IAutoMovieModelPart } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { halfTrackEquineLunge } from "./halfTrackEquineLunge";

function pastern(id: string, x: number, tilt: number): IAutoMovieModelPart {
  const half: number = (tilt * Math.PI) / 360;
  return {
    id,
    name: null,
    geometry: { type: "primitive", shape: { type: "capsule", radius: 0.03, height: 0.1 } },
    material: null,
    attachedBone: null,
    // A turn about +Z by 180 + tilt degrees: the bar hangs down, its end swung sideways.
    transform: {
      translation: { x, y: 0.1, z: 0.4 },
      rotation: { x: 0, y: 0, z: Math.cos(half), w: -Math.sin(half) },
      scale: { x: 1, y: 1, z: 1 },
    },
  };
}

describe("halfTrackEquineLunge", (): void => {
  test("halves the fore hooves' lateral spacing", (): void => {
    assert.ok(nclose(halfTrackEquineLunge([pastern("leftForePastern", 0.21, 0), pastern("rightForePastern", -0.19, 0)]), 0.2, 1e-12));
  });

  test("measures at the hooves, not at the bar centres", (): void => {
    // Each bar's end swings 0.05 * sin(30 degrees) = 0.025 m out under a 30 degree splay.
    const splayed: number = halfTrackEquineLunge([pastern("leftForePastern", 0.2, 30), pastern("rightForePastern", -0.2, -30)]);
    assert.ok(nclose(Math.abs(splayed - 0.2), 0.025, 1e-12));
  });
});
