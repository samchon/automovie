import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readHumanRefusalFacts } from "./readHumanRefusalFacts";

test("readHumanRefusalFacts fills an unnamed place and an absent feasible set", () => {
  assert.deepEqual(
    readHumanRefusalFacts({ kind: "cut", axis: "cut", value: "x", reason: "r", fix: "f" }),
    {
      kind: "cut",
      performer: "",
      act: "",
      instance: 0,
      group: undefined,
      axis: "cut",
      value: "x",
      feasible: null,
      reason: "r",
      fix: "f",
    },
  );
});

test("readHumanRefusalFacts keeps every given field", () => {
  const feasible = { kind: "alternatives", values: ["a"] } as const;
  const facts = readHumanRefusalFacts({
    kind: "rule",
    performer: "bo",
    act: "sit",
    instance: 3,
    group: 1,
    axis: "seat",
    value: 0,
    feasible,
    reason: "r",
    fix: "f",
  });
  assert.equal(facts.performer, "bo");
  assert.equal(facts.act, "sit");
  assert.equal(facts.instance, 3);
  assert.equal(facts.group, 1);
  assert.equal(facts.feasible, feasible);
});
