import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { name } from "./name";

test("names a hit track by its struck subject, and its striker when given", () => {
  assert.equal(name({ on: "tia" }), "hit:tia");
  assert.equal(name({ on: "tia", by: "abe" }), "hit:tia:abe");
});

test("keeps the striker separable after the first colon", () => {
  const track: string = name({ on: "red", by: "blue" });
  const [on, by] = track.slice("hit:".length).split(":");
  assert.deepEqual([on, by], ["red", "blue"]);
});
