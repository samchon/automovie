import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareOffset } from "./prepareOffset";

describe("prepareOffset", () => {
  test("reads the grip and fist frames from the side's declared sockets", async () => {
    const stored: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const socket = (x: number): IAutoMovieHumanoidSurfaces.IFrame => ({
      bone: "rightHand",
      point: { x, y: -0.01, z: 0.02 },
      normal: { x: 0, y: 1, z: 0 },
      forward: { x: 0, y: 0, z: 1 },
    });
    const body: IAutoMovieMotionHumanBody = {
      ...stored,
      surfaces: {
        ...stored.surfaces,
        sockets: {
          ...stored.surfaces.sockets,
          gripRight: socket(0.03),
          fistRight: socket(0.06),
          gripLeft: socket(-0.03),
          fistLeft: socket(-0.06),
        },
      },
    };
    for (const [side, surface, x] of [
      ["right", "grip", 0.03],
      ["right", "fist", 0.06],
      ["left", "grip", -0.03],
      ["left", "fist", -0.06],
    ] as const)
      assert.deepEqual(prepareOffset(body, side, surface)(), {
        point: { x, y: -0.01, z: 0.02 },
        normal: { x: 0, y: 1, z: 0 },
        forward: { x: 0, y: 0, z: 1 },
      });
  });
});
