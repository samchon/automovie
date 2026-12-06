import type { IAutoMovieActionTarget } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ITargetContext } from "./ITargetContext";
import { validateTargetIds } from "./validateTargetIds";

function sink(): { items: unknown[][]; push: (...args: unknown[]) => void } {
  const items: unknown[][] = [];
  return { items, push: (...args: unknown[]): void => void items.push(args) };
}

function setup(formations: string[]) {
  const out = sink();
  const context = {
    out,
    nodeIds: new Set(["a"]),
    nodePositions: new Map([["a", { x: 0, y: 0, z: 0 }]]),
    formationById: new Map(formations.map((id) => [id, {}])),
    skeleton: () => ({ bones: [{ bone: "head" }] }),
    hasActorContext: undefined,
  } as unknown as ITargetContext;
  return { out, context };
}

const target = (value: object): IAutoMovieActionTarget => value as IAutoMovieActionTarget;

describe("validateTargetIds", (): void => {
  test("a bone target is valid when its bone is", (): void => {
    const { out, context } = setup([]);
    assert.equal(validateTargetIds(context, target({ kind: "bone", node: "a", bone: "head" }), "$t", "look"), true);
    assert.equal(validateTargetIds(context, target({ kind: "bone", node: "b", bone: "head" }), "$t", "look"), false);
    assert.equal(out.items.length, 1);
  });

  test("reports each unplaced member and unknown formation by index", (): void => {
    const { out, context } = setup(["crowd"]);
    const valid = validateTargetIds(context, target({ kind: "group", nodes: ["a", "x", "y"], formations: ["crowd", "ghost"] }), "$t", "look");
    assert.equal(valid, false);
    assert.deepEqual(out.items.map((item) => item[1]), ["$t.nodes[1]", "$t.nodes[2]", "$t.formations[1]"]);
    assert.match(String(out.items[2]![2]), /\(crowd\)/);
  });

  test("names the absence of compiled formations", (): void => {
    const { out, context } = setup([]);
    validateTargetIds(context, target({ kind: "group", nodes: ["a"], formations: ["f"] }), "$t", "look");
    assert.match(String(out.items[0]![2]), /none were supplied/);
  });

  test("a group without formations or another kind needs no id", (): void => {
    const { out, context } = setup([]);
    assert.equal(validateTargetIds(context, target({ kind: "group", nodes: ["a"] }), "$t", "look"), true);
    assert.equal(validateTargetIds(context, target({ kind: "point", point: { x: 0, y: 0, z: 0 } }), "$t", "look"), true);
    assert.equal(out.items.length, 0);
  });
});
