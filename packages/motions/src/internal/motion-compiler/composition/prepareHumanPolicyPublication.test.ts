import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanPolicyPublication } from "./prepareHumanPolicyPublication";

test("a single published table shares its copier but never its mutable output across binds", () => {
  const any: NonNullable<IAutoMovieMotionHumanPreparedCuts["any"]> = [
    { kind: "inertialize", entry: 0, window: { start: 0, end: 1 } },
  ];
  const interrupts: IAutoMovieMotionHumanPreparedCuts = { any, walk: any };
  const bind = prepareHumanPolicyPublication({ family: "rest", interrupts });
  assert.ok(bind);
  type Copier = <T>(value: T) => T;
  const copiers = new Set<Copier>();
  for (let i: number = 0; i < 3; ++i) {
    const publish: Copier = bind();
    copiers.add(publish);
    assert.equal(publish(undefined), undefined);
    const cuts = publish(interrupts);
    assert.equal(cuts.any, cuts.walk);
    assert.notEqual(cuts.any, any);
    assert.equal(cuts.any![0]!.entry, 0);
    Reflect.set(cuts.walk![0]!, "entry", 1);
  }
  assert.equal(copiers.size, 1);
});

test("distinct selected tables share a child only inside the current publication", () => {
  const any: NonNullable<IAutoMovieMotionHumanPreparedCuts["any"]> = [
    { kind: "inertialize", entry: 0, window: { start: 0, end: 1 } },
  ];
  const interrupts: IAutoMovieMotionHumanPreparedCuts = { any };
  const accepts: IAutoMovieMotionHumanPreparedCuts = { walk: any };
  const bind = prepareHumanPolicyPublication({ interrupts, accepts });
  assert.ok(bind);
  const first = bind();
  const second = bind();
  const a = first(interrupts);
  const b = second(accepts);
  assert.equal(first(accepts).walk, a.any);
  assert.equal(second(interrupts).any, b.walk);
  assert.notEqual(a.any, b.walk);
});
