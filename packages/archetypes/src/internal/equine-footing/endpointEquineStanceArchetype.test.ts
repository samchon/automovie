import type { IAutoMovieModelPart } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { endpointEquineStanceArchetype } from "./endpointEquineStanceArchetype";

describe("endpointEquineStanceArchetype", (): void => {
  test("reads the far end of the limb's last bar", (): void => {
    // An unturned pastern centred 0.375 m up with length 0.25 starts at 0.25 m
    // and ends at 0.5 m along +Y.
    const pastern: IAutoMovieModelPart = {
      id: "leftForePastern",
      name: null,
      material: null,
      attachedBone: null,
      geometry: {
        type: "primitive",
        shape: { type: "cylinder", radius: 0.02, height: 0.25 },
      },
      transform: {
        translation: { x: 0.25, y: 0.375, z: 0.5 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
    };
    assert.deepEqual(endpointEquineStanceArchetype([pastern], "leftFore"), {
      x: 0.25,
      y: 0.5,
      z: 0.5,
    });
  });

  test("refuses a limb whose last bar is missing", (): void => {
    assert.throws(
      (): unknown => endpointEquineStanceArchetype([], "rightHind"),
      /is missing/,
    );
  });
});
