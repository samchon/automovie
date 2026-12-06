import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieResolvedBone } from "@automovie/interface";
import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { preparePlaced } from "./prepare-human-fit-balance-at/preparePlaced";
import { prepareHumanFitBalance } from "./prepareHumanFitBalance";

describe("prepareHumanFitBalance", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const read = prepareHumanFitBalance(body);
  const s: number = Math.SQRT1_2;
  const bones: IAutoMovieResolvedBone[] = [];
  bones[AutoMovieEngineBoneIndex.leftFoot] = {
    bone: "leftFoot",
    localRotation: { x: 0, y: 0, z: 0, w: 1 },
    worldPosition: { x: 0.1, y: 0.08, z: 0 },
    worldRotation: { x: 0, y: s, z: 0, w: s },
  };
  bones[AutoMovieEngineBoneIndex.rightFoot] = {
    bone: "rightFoot",
    localRotation: { x: 0, y: 0, z: 0, w: 1 },
    worldPosition: { x: -0.1, y: 0.08, z: 0 },
    worldRotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const points = [
    { x: 0.2, y: 0, z: -0.1 },
    { x: 0.2, y: 0, z: 0.2 },
    { x: -0.2, y: 0, z: 0.2 },
    { x: -0.2, y: 0, z: -0.1 },
  ];
  const owners = ["leftFoot", "leftFoot", "rightFoot", "rightFoot"] as const;

  test("measures the centre's signed distance inside every edge of the base", () => {
    const reading = read(bones, points, { x: 0, y: 0.9, z: 0 }, owners);
    // The centre lies 0.2 m from the side edges, 0.1 m from the back and 0.2 m from the front.
    assert.deepEqual(reading.inside.map((d: number): number => Math.round(d * 1e12) / 1e12).sort(), [0.1, 0.2, 0.2, 0.2]);
    const outside = read(bones, points, { x: 0.5, y: 0.9, z: 0 }, owners);
    assert.ok(Math.min(...outside.inside) < 0);
  });

  test("records each corner as a point riding its owner bone", () => {
    const reading = read(bones, points, { x: 0, y: 0.9, z: 0 }, owners);
    assert.equal(reading.riders!.length, 4);
    for (const rider of reading.riders!) {
      const back = preparePlaced(rider)(bones);
      assert.ok(Math.hypot(back.x - rider.world.x, back.y - rider.world.y, back.z - rider.world.z) < 1e-15);
    }
  });

  test("records no riders without owners", () => {
    const reading = read(bones, points, { x: 0, y: 0.9, z: 0 });
    assert.equal(reading.riders, undefined);
    assert.equal(reading.through, undefined);
  });
});
