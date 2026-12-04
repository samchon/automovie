import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeSled as Sled } from "../index";

test("sled handles mirror one another from the pusher's perspective", (): void => {
  for (const seed of [undefined, 0, 19]) {
    const sled = Sled.create({}, seed);
    const left = sled.affordance("left").frame.translation;
    const right = sled.affordance("right").frame.translation;
    assert.ok(left.x > 0 && right.x < 0);
    assert.ok(Math.hypot(left.x + right.x, left.y - right.y, left.z - right.z) <= 1e-9);
  }
});
