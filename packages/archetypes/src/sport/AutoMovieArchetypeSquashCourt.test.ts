import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeSquashCourt as Squash } from "../index";

test("the squash court locates the tin and T from the regulation front wall", (): void => {
  const court = Squash.create();
  const front: number = court.affordance("front").frame.translation.z;
  assert.ok(Math.abs(front - court.affordance("back").frame.translation.z - 9.75) <= 1e-9);
  assert.ok(Math.abs(front - court.affordance("t").frame.translation.z - 5.44) <= 1e-9);
  assert.ok(Math.abs(court.affordance("tin").frame.translation.y - 0.48) <= 1e-9);
});
