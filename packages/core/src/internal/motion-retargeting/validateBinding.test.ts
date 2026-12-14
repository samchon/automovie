import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreViolationCollector } from "../validation-diagnostics/AutoMovieCoreViolationCollector";
import { validateBinding } from "./validateBinding";

describe("validateBinding", () => {
  test("accepts an absent binding", () => {
    const collector = new AutoMovieCoreViolationCollector();
    validateBinding("sourceBinding", undefined, ["hips"], collector);
    assert.equal(collector.items.length, 0);
  });
  test("reports each required bone the binding leaves unmapped", () => {
    const collector = new AutoMovieCoreViolationCollector();
    validateBinding("targetBinding", { boneMap: { hips: "Pelvis" } } as never, ["hips", "spine", "head"], collector);
    assert.deepEqual(collector.items.map((v) => [v.kind, v.path]), [
      ["type", "$input.targetBinding.boneMap.spine"],
      ["type", "$input.targetBinding.boneMap.head"],
    ]);
  });
});
