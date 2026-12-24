import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { SCENE_GESTURES } from "../../scenes/data/SCENE_GESTURES";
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
  test("leaves out what cannot be bound and plays the actions around it under their own ids", () => {
    const stand = (hold: number, over?: IPlaygroundComposition.IAction[]): IPlaygroundComposition.IAction =>
      ({ name: "stand", params: { hold }, ...(over === undefined ? {} : { over }) });
    const nod: IPlaygroundComposition.IAction = { name: "nod", params: { ...SCENE_GESTURES.nod } };
    const compose = (middle: IPlaygroundComposition.IAction): IPlaygroundComposition => ({
      version: 3,
      seed: "left-out",
      performers: [
        {
          subject: "actor", body: "m1", x: 0, z: 0, yaw: 0, proficiency: "trained",
          actions: [stand(1), middle, stand(2)],
        },
        { subject: "other", body: "m2", x: 0, z: 1, yaw: 180, proficiency: "trained", actions: [stand(1)] },
      ],
      mutuals: [{
        name: "shoulderClasp", cast: { one: "actor", other: "other" },
        params: { approach: 0.4, hold: 0.8, withdraw: 0.4, side: "right" },
      }],
    });
    const whole = PlaygroundChain.build(compose(stand(0.5, [nod])));
    assert.ok(whole.success, whole.success ? undefined : JSON.stringify(whole.errors));
    const missing = PlaygroundChain.build(compose({ name: "unknownAction", params: {}, over: [nod] }));
    assert.ok(!missing.success);
    assert.deepEqual(missing.errors.map(({ path }) => path), ["action.name"]);
    const ids = ({ value }: Pick<ReturnType<typeof PlaygroundChain.build>, "value">, subject: string): (string | undefined)[] =>
      value.get(subject)!.actions.map(({ id }) => id);
    const actor = ids(whole, "actor");
    // The bound middle action and the nod over it are the second and the third.
    assert.equal(actor.length, 5);
    assert.deepEqual(ids(missing, "actor"), [actor[0], actor[3], actor[4]]);
    assert.deepEqual(ids(missing, "other"), ids(whole, "other"));
  });

  test("plays a saved blow without what its present form has no input for, and names it", () => {
    const built = build({
      name: "jab",
      params: { target: { type: "place", name: "ahead" }, outcome: { type: "extend" } },
      unstated: { spin: true },
    });
    assert.ok(!built.success);
    assert.deepEqual(built.errors.map(({ path, location }) => [path, location?.act]), [["params.spin", "jab"]]);
    assert.equal(built.value.get("actor")?.actions.length, 1);
  });

  test("names a saved action without a declared input at that input and its performer", () => {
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

  test("names an action the inventory does not bind", () => {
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
