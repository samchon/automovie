import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ITargetContext } from "./ITargetContext";
import { validateBoneTarget } from "./validateBoneTarget";

function sink(): { items: unknown[][]; push: (...args: unknown[]) => void } {
  const items: unknown[][] = [];
  return { items, push: (...args: unknown[]): void => void items.push(args) };
}

function context(over: Partial<Record<keyof ITargetContext, unknown>>) {
  const out = sink();
  return {
    out,
    context: {
      out,
      nodeIds: new Set(["a"]),
      skeleton: () => ({ bones: [{ bone: "head" }] }),
      hasActorContext: undefined,
      ...over,
    } as unknown as ITargetContext,
  };
}

describe("validateBoneTarget", (): void => {
  test("accepts a bone carried by a staged rigged actor", (): void => {
    const { out, context: c } = context({});
    validateBoneTarget(c, "a", "head", "$p");
    assert.equal(out.items.length, 0);
  });

  test("reports one fault by the first failing stage", (): void => {
    const cases: [Partial<Record<keyof ITargetContext, unknown>>, string, string][] = [
      [{ nodeIds: new Set() }, "$p.node", "a"],
      [{ hasActorContext: () => false }, "$p.node", "a"],
      [{ skeleton: () => null }, "$p.bone", "head"],
      [{ skeleton: () => ({ bones: [{ bone: "hips" }] }) }, "$p.bone", "head"],
    ];
    for (const [over, path, value] of cases) {
      const { out, context: c } = context(over);
      validateBoneTarget(c, "a", "head", "$p");
      assert.equal(out.items.length, 1);
      assert.deepEqual([out.items[0]![0], out.items[0]![1], out.items[0]![3]], ["type", path, value]);
    }
  });
});
