import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { locateHumanRefusal } from "./locateHumanRefusal";

const where = { performer: "ann", act: "wave", instance: 2 };

test("locateHumanRefusal keeps a fully located refusal's identity", () => {
  const located = new AutoMovieMotionHumanRefusal({ kind: "rule", performer: "bo", act: "sit", instance: 1, axis: "a", value: 0, reason: "r", fix: "f" });
  assert.equal(locateHumanRefusal(located, where, AutoMovieMotionHumanRefusal), located);
});

test("locateHumanRefusal fills only the missing place fields", () => {
  const partial = new AutoMovieMotionHumanRefusal({ kind: "rule", act: "sit", group: 4, axis: "a", value: 0, reason: "r", fix: "f" });
  const located = locateHumanRefusal(partial, where, AutoMovieMotionHumanRefusal);
  assert.notEqual(located, partial);
  assert.equal(located.performer, "ann");
  assert.equal(located.act, "sit");
  assert.equal(located.instance, 2);
  assert.equal(located.group, 4);
  assert.equal(located.message, "ann.sit#2 a: r; fix: f");
});
