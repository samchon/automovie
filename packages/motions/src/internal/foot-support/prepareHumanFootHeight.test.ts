import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { prepareHumanFootHeight } from "./prepareHumanFootHeight";

describe("prepareHumanFootHeight", async () => {
  const body = await humanFixtureBody("m-average");
  const flat = { ankle: { x: 0.1, y: 0.09, z: 0.3 }, rotation: AutoMovieEngineQuaternion.identity() };

  test("adds the point's rest offset to an unturned ankle's height", () => {
    for (const point of ["heel", "ball", "toe", "sole", "mtp"] as const) {
      const offset = prepareHumanFootOffset(body, "left", point)(0);
      assert.ok(nclose(prepareHumanFootHeight(body, "left", point)(flat), 0.09 + offset.y, 1e-12), point);
    }
  });

  test("reads the toes flat by default", () => {
    assert.equal(
      prepareHumanFootHeight(body, "right", "toe")(flat),
      prepareHumanFootHeight(body, "right", "toe", 0)(flat),
    );
  });

  test("moves a point on the toes with their bend but leaves the heel in place", () => {
    assert.notEqual(
      prepareHumanFootHeight(body, "left", "toe", 30)(flat),
      prepareHumanFootHeight(body, "left", "toe", 0)(flat),
    );
    assert.equal(
      prepareHumanFootHeight(body, "left", "heel", 30)(flat),
      prepareHumanFootHeight(body, "left", "heel", 0)(flat),
    );
  });
});
