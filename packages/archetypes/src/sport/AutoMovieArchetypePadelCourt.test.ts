import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypePadelCourt as Padel } from "../index";

test("the padel net and back walls stand at regulation height and distance", (): void => {
  const court = Padel.create();
  assert.ok(Math.abs(court.affordance("net").frame.translation.y - 0.88) <= 1e-9);
  const distance: number = court.affordance("far").frame.translation.z - court.affordance("end").frame.translation.z;
  assert.ok(Math.abs(distance - 20) <= 1e-9);
});
