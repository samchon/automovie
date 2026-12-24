import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { PlaygroundChain } from "./PlaygroundChain";

/** Build the chain of one performer who plays one saved action. */
function build(action: IPlaygroundComposition.IAction): ReturnType<typeof PlaygroundChain.build> {
  return PlaygroundChain.build({
    version: 3,
    seed: "chain",
    performers: [
      {
        subject: "actor",
        body: "m1",
        x: 0,
        z: 0,
        yaw: 0,
        proficiency: "trained",
        actions: [action],
      },
    ],
    mutuals: [],
  });
}

describe("PlaygroundChain.build", () => {
  test("refuses a saved action without a declared input at that input and its performer", () => {
    const refused = build({ name: "crabWalk", params: { to: { x: 0, z: 0 } } });
    assert.ok(!refused.success);
    const finding = refused.errors.find(({ path }) => path === "params.to");
    assert.equal(finding?.location?.subject, "actor");
    assert.deepEqual(refused.value.get("actor")?.actions, []);

    const bound = build({
      name: "crabWalk",
      params: { to: { x: 0, y: 0, z: 0 }, count: 1, lower: 1, cycle: 1.2, lift: 0.04 },
    });
    assert.ok(bound.success);
    assert.equal(bound.value.get("actor")?.actions.length, 1);
  });

  test("refuses an action the inventory does not bind by its name", () => {
    const refused = build({ name: "unknownAction", params: {} });
    assert.ok(!refused.success);
    assert.deepEqual(refused.value.get("actor")?.actions, []);
    const [finding] = refused.errors;
    assert.ok(finding?.domain === "constraint");
    assert.equal(finding.path, "action.name");
    assert.equal(finding.value, "unknownAction");
    assert.equal(finding.location?.subject, "actor");
    assert.equal(finding.location?.act, "unknownAction");
  });
});
