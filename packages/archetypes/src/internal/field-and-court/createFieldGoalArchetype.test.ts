import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createFieldGoalArchetype } from "./createFieldGoalArchetype";

describe("createFieldGoalArchetype", (): void => {
  test("builds a football goal by default", (): void => {
    assert.equal(createFieldGoalArchetype({}, 1).name, "football goal");
  });

  test("frames ice hockey and lacrosse goals with round pipe and the rest with square bars", (): void => {
    for (const kind of ["iceHockeyGoal", "lacrosseGoal"] satisfies ("iceHockeyGoal" | "lacrosseGoal")[]) assert.equal(createFieldGoalArchetype({ kind }, 1).affordance("crossbar").symmetry, "round", kind);
    for (const kind of ["footballGoal", "fieldHockeyGoal", "handballGoal"] satisfies ("footballGoal" | "fieldHockeyGoal" | "handballGoal")[]) assert.equal(createFieldGoalArchetype({ kind }, 1).affordance("crossbar").symmetry, "half", kind);
  });

  test("offers no circular rim opening, which only the hoop has", (): void => {
    const goal = createFieldGoalArchetype({}, 2);
    assert.equal(goal.affordances.some((affordance) => affordance.kind === "circular-aperture"), false);
  });
});
