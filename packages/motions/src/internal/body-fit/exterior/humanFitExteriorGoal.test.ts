import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_FIT_EXTERIOR_HELD_GOAL } from "../HUMAN_FIT_EXTERIOR_HELD_GOAL";
import type { IHumanFitExteriorPair } from "./IHumanFitExteriorPair";
import { humanFitExteriorGoal } from "./humanFitExteriorGoal";

describe("humanFitExteriorGoal", () => {
  // The goal reads only whether the pair is held and its clearance.
  function pair(fields: Pick<IHumanFitExteriorPair, "held" | "clearance">): IHumanFitExteriorPair {
    return { key: "k", segment: 0, bone: "leftHand", subject: "cup", part: "body", ...fields } as IHumanFitExteriorPair;
  }

  test("holds a held pair at the held goal, whatever its clearance", () => {
    assert.equal(humanFitExteriorGoal(pair({ held: true })), HUMAN_FIT_EXTERIOR_HELD_GOAL);
    assert.equal(
      humanFitExteriorGoal(pair({ held: true, clearance: 0.05 })),
      HUMAN_FIT_EXTERIOR_HELD_GOAL,
    );
  });

  test("keeps a free pair its clearance, or touching without one", () => {
    assert.equal(humanFitExteriorGoal(pair({ clearance: 0.05 })), 0.05);
    assert.equal(humanFitExteriorGoal(pair({})), 0);
  });
});
