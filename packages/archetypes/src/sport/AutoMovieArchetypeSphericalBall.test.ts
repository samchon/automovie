import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieArchetypeSphericalBall } from "./AutoMovieArchetypeSphericalBall";

test("the size-seven basketball publishes a single sphere and a two-hand centre grip", (): void => {
  const goal = AutoMovieArchetypeSphericalBall.create({ kind: "basketball" });
  const [ball] = goal.shapes();
  const radius = 0.76 / (2 * Math.PI);
  assert.equal(goal.shapes().length, 1);
  assert(ball?.kind === "sphere");
  assert(Math.abs(ball.radius - radius) < 1e-12);
  const grip = goal.affordance("grip");
  assert.equal(grip.grip, "two-hand");
  assert(Math.abs(grip.frame.translation.y - radius) < 1e-12);
});
