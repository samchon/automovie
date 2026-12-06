import { AutoMovieEngineVector3 } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeBall } from "../../sport/AutoMovieArchetypeBall";
import { BALL_BUILD_UNITS } from "./BALL_BUILD_UNITS";
import { contactsBallBuild } from "./contactsBallBuild";

function ball(diameter: number, high: number) {
  const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeBall.Affordance, AutoMovieArchetypeBall.Dimension>({
    material: "rubber",
    name: "ball",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeBall.Dimension>("ball", BALL_BUILD_UNITS, undefined),
  });
  builder.ball("ball", diameter / 2, AutoMovieEngineVector3.create(0, high / 2, 0));
  contactsBallBuild(builder, diameter, high);
  return builder.build(1);
}

describe("contactsBallBuild", (): void => {
  test("holds the ball round its middle, its whole height in the hand", (): void => {
    const grip = ball(0.07, 0.07).affordance("grip");
    assert.deepEqual(grip.frame.translation, { x: 0, y: 0.035, z: 0 });
    assert.equal(grip.aperture, 0.07);
    assert.equal(grip.kind, "handle");
  });

  test("takes a ball wider than 0.2 m in two hands and one at most that wide in one", (): void => {
    assert.equal(ball(0.24, 0.24).affordance("grip").grip, "two-hand");
    assert.equal(ball(0.2, 0.2).affordance("grip").grip, "power");
    assert.equal(ball(0.068, 0.068).affordance("grip").grip, "power");
  });

  test("puts the top surface at the ball's height, for a squat puck too", (): void => {
    assert.deepEqual(ball(0.22, 0.22).affordance("top").frame.translation, { x: 0, y: 0.22, z: 0 });
    assert.deepEqual(ball(0.076, 0.025).affordance("top").frame.translation, { x: 0, y: 0.025, z: 0 });
  });
});
