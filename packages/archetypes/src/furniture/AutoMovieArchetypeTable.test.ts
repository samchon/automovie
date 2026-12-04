import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeTable as Table } from "../index";

describe("Counter tables", (): void => {
  test("extend a sized service counter's stacking site to the edge of its top", (): void => {
    const standard = Table.create({ kind: "serviceCounter" }).affordance("top");
    const counter = Table.create({ kind: "serviceCounter", size: "length36" });
    const top = counter.affordance("top");
    const stack = counter.affordance("stack");
    assert.ok(Math.abs(standard.width! - 0.762) <= 1e-12);
    assert.ok(Math.abs(top.width! - 0.9144) <= 1e-12);
    assert.deepEqual(stack.frame.translation, top.frame.translation);
    assert.ok(stack.extent);
    assert.ok(Math.abs(Math.max(...stack.extent.map((point: IAutoMovieVector3): number => point.x)) - 0.4572) <= 1e-12);
  });

  test("leave knee clearance on the sitting side of the bar", (): void => {
    const shapes = Table.create({ kind: "bar" }).shapes();
    const top = shapes.find((shape) => shape.id === "top");
    const base = shapes.find((shape) => shape.id === "base");
    assert.ok(top?.kind === "box" && base?.kind === "box");
    const front: number = top.transform.position.z + top.halfExtents.z;
    const back: number = top.transform.position.z - top.halfExtents.z;
    assert.ok(Math.abs(top.transform.position.y + top.halfExtents.y - 1.067) <= 1e-3);
    assert.ok(Math.abs(front - (base.transform.position.z + base.halfExtents.z) - 0.305) <= 1e-3);
    assert.ok(Math.abs(back - (base.transform.position.z - base.halfExtents.z)) <= 1e-3);
  });
});
