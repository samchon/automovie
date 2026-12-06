import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareLieDownHips } from "./prepareLieDownHips";

describe("prepareLieDownHips", () => {
  function posture(yaw: number, pitch: number): IAutoMovieMotionHumanPosture {
    return { root: { x: 0.4, y: 0.1, z: -1 }, yaw, pitch, roll: 0, joints: {}, limbs: {} };
  }
  function near(a: IAutoMovieVector3, b: IAutoMovieVector3, label: string): void {
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) <= 1e-12, label);
  }

  test("sets the rest pelvis on the root for an upright, unturned body", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const rest: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
    near(prepareLieDownHips({ body })(posture(0, 0)), { x: 0.4 + rest.x, y: 0.1 + rest.y, z: -1 + rest.z }, "upright");
  });

  test("turns the rest pelvis about +Y by the heading, x to -z at a quarter turn", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const rest: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
    near(prepareLieDownHips({ body })(posture(90, 0)), { x: 0.4 + rest.z, y: 0.1 + rest.y, z: -1 - rest.x }, "quarter");
  });

  test("tips the pelvis forward about the turned left axis, keeping its distance from the root", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const rest: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
    const lying: IAutoMovieVector3 = prepareLieDownHips({ body })(posture(0, 90));
    const offset: IAutoMovieVector3 = { x: lying.x - 0.4, y: lying.y - 0.1, z: lying.z + 1 };
    assert.ok(Math.abs(Math.hypot(offset.x, offset.y, offset.z) - Math.hypot(rest.x, rest.y, rest.z)) <= 1e-12);
    // A quarter pitch forward lays the pelvis's height along the heading.
    assert.ok(Math.abs(offset.z - rest.y) <= 1e-9);
  });
});
