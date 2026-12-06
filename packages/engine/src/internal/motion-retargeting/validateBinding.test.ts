import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { validateBinding } from "./validateBinding";

describe("validateBinding", () => {
  test("accepts an absent binding", () => {
    const collector = new AutoMovieEngineViolationCollector();
    validateBinding("sourceBinding", undefined, ["hips"], collector);
    assert.equal(collector.items.length, 0);
  });
  test("reports each required bone the binding leaves unmapped", () => {
    const collector = new AutoMovieEngineViolationCollector();
    validateBinding("targetBinding", { boneMap: { hips: "Pelvis" } } as never, ["hips", "spine", "head"], collector);
    assert.deepEqual(collector.items.map((v) => [v.kind, v.path]), [
      ["type", "$input.targetBinding.boneMap.spine"],
      ["type", "$input.targetBinding.boneMap.head"],
    ]);
  });
});
