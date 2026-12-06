import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanFoot, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanFootPoint } from "./prepareHumanFootPoint";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const HALF_TURN_Y = { x: 0, y: 1, z: 0, w: 0 };

describe("prepareHumanFootPoint", () => {
  test("moves the point with the ankle: a shifted placement shifts it by the same vector", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const read = prepareHumanFootPoint(body, "left", "toe")();
    const at: IAutoMovieMotionHumanFoot.IPlacement = { ankle: { x: 0.1, y: 0.08, z: 0 }, rotation: IDENTITY };
    const shifted: IAutoMovieMotionHumanFoot.IPlacement = { ankle: { x: 1.1, y: 0.08, z: -2 }, rotation: IDENTITY };
    const a: IAutoMovieVector3 = read(at);
    const b: IAutoMovieVector3 = read(shifted);
    assert.ok(vclose({ x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }, { x: 1, y: 0, z: -2 }));
  });

  test("turns the point about the ankle with the foot", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const read = prepareHumanFootPoint(body, "right", "heel")();
    const ankle: IAutoMovieVector3 = { x: 0, y: 0.08, z: 0 };
    const forward: IAutoMovieVector3 = read({ ankle, rotation: IDENTITY });
    const back: IAutoMovieVector3 = read({ ankle, rotation: HALF_TURN_Y });
    assert.ok(vclose({ x: back.x, y: back.y, z: back.z }, { x: -forward.x, y: forward.y, z: -forward.z }));
  });

  test("reads toes at zero when none is given", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const at: IAutoMovieMotionHumanFoot.IPlacement = { ankle: { x: 0, y: 0.08, z: 0 }, rotation: IDENTITY };
    assert.deepEqual(prepareHumanFootPoint(body, "left", "ball")()(at), prepareHumanFootPoint(body, "left", "ball")(0)(at));
  });
});
