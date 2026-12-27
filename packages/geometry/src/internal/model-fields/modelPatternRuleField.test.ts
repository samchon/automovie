import assert from "node:assert/strict";
import { test } from "vitest";

import type { IModelField } from "./IModelField";
import { MODEL_SHAPE_FIELD } from "./MODEL_SHAPE_FIELD";
import { modelPatternRuleField } from "./modelPatternRuleField";
import { readModelField } from "./readModelField";

test("growth bounds and pattern elements return to the same shape fields on demand", () => {
  let calls = 0;
  const rule: IModelField = modelPatternRuleField(() => {
    ++calls;
    return MODEL_SHAPE_FIELD;
  });
  const growth = rule.types!.growth!;
  const within = readModelField(growth.within!).fields!;
  assert.equal(calls, 0);
  const shape = readModelField(within.shape!);
  assert.equal(shape, MODEL_SHAPE_FIELD);
  assert.equal(calls, 1);
  const pattern = shape.types!.pattern!;
  assert.equal(readModelField(pattern.element!), shape);
  const rules = readModelField(pattern.rule!).types!;
  assert.deepEqual(Object.keys(rules), ["lattice", "scatter", "strings", "growth"]);
  assert.equal(readModelField(readModelField(rules.growth!.within!).fields!.shape!), shape);
  assert.equal(readModelField(shape.types!.sphere!.radius!).number, "m");
  assert.equal(rules.growth!.width, undefined);
});
