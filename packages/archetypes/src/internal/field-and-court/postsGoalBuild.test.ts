import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeGoal } from "../../sport/AutoMovieArchetypeGoal";
import { GOAL_BUILD_UNITS } from "./GOAL_BUILD_UNITS";
import { postsGoalBuild } from "./postsGoalBuild";

function posts(x: number, height: number, aperture?: number) {
  const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeGoal.Affordance, AutoMovieArchetypeGoal.Dimension>({
    material: "steel",
    name: "posts",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeGoal.Dimension>("goal", GOAL_BUILD_UNITS, undefined),
  });
  builder.box("frame", AutoMovieEngineVector3.create(2 * x, height, 0.1), AutoMovieEngineVector3.create(0, height / 2, 0));
  postsGoalBuild(builder, x, height, aperture);
  return builder.build(1);
}

describe("postsGoalBuild", (): void => {
  test("grips each post at half its height, mirrored across X, its bar running up", (): void => {
    const model = posts(1.5, 2);
    for (const [id, sign] of [["leftPost", 1], ["rightPost", -1]] satisfies ["leftPost" | "rightPost", number][]) {
      const post = model.affordance(id);
      assert.deepEqual(post.frame.translation, { x: sign * 1.5, y: 1, z: 0 });
      assert.equal(post.length, 2);
      assert.equal(post.grip, "power");
      const along = AutoMovieEngineQuaternion.rotateVector(post.frame.rotation, AutoMovieEngineVector3.create(1, 0, 0));
      assert(Math.abs(along.y - 1) <= 1e-12, `${id} runs up`);
    }
  });

  test("makes a post round without an aperture and half-symmetric with one", (): void => {
    const round = posts(1, 2).affordance("leftPost");
    assert.equal(round.symmetry, "round");
    assert.equal(round.aperture, undefined);
    const square = posts(1, 2, 0.12).affordance("rightPost");
    assert.equal(square.symmetry, "half");
    assert.equal(square.aperture, 0.12);
  });
});
