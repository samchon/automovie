import type {
  IAutoMovieCameraProjection,
  IAutoMovieExportSource,
  IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareDeliveryTrack } from "./prepareDeliveryTrack";

test("only a perspective camera takes a track of its field of view", (): void => {
  const source: string[] = ["scene", "set", "camera", "eye"];
  const track: IAutoMovieExportSource.IChannel = { source, path: "yfov", times: [0, 1], interpolation: "LINEAR" };
  const binding: IAutoMovieFilmDeliveryPlan.IBinding = {
    entryId: "move", path: ["move", ...source, "yfov"], type: "pointer", pointer: "/cameras/0/perspective/yfov",
  };
  const cases: [IAutoMovieCameraProjection | undefined, boolean][] = [
    [undefined, true],
    [{ type: "perspective", shiftY: 0.2 }, true],
    [{ type: "orthographic", height: 4 }, false],
    [{ type: "panorama" }, false],
  ];
  for (const [projection, taken] of cases) {
    const reader: ReturnType<typeof prepareDeliveryTrack> = prepareDeliveryTrack({
      entryId: "move", output: [0, 1], source: null, origin: 0, localStart: 0, localEnd: 1, clip: null, aspect: 2,
      scene: { id: "set", name: null, nodes: [], lights: [], cameras: [{
        id: "eye", fovY: 60, near: 0.1, far: 100,
        depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 0.1 },
        transform: {
          translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
        },
        ...(projection === undefined ? {} : { projection }),
      }] },
    }, track, binding, { format: "glb", recipient: "reader", extensions: ["KHR_animation_pointer"], influences: 4 },
    (): void => {});
    assert.equal(reader !== null, taken);
  }
});
