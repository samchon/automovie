import assert from "node:assert/strict";
import { test } from "vitest";

import { humanBodyMeasure } from "./humanBodyMeasure";
import { humanMeasureInput } from "./humanMeasureInput";

test.each([16, 32])("projection reads only necessary prior values in %d tape pairs", (count): void => {
  let priors = 0;
  let bodies = 0;
  const prior = { type: "mass", massKg: 68, ageYears: 30 } as const;
  function read(calfCircumference: number) {
    const body = {
      get value() {
        ++bodies;
        return { sex: "female", stature: 1630, calfCircumference };
      },
      child: () => ({ value: calfCircumference }),
    };
    const member = {
      child: () => ({ child: () => ({ child: () => body }) }),
      field: (key: string) => key === "prior" ? { get value() { ++priors; return prior; } } : undefined,
    };
    return humanBodyMeasure(humanMeasureInput(member as unknown as Parameters<typeof humanMeasureInput>[0], "shankRadius"));
  }
  for (let i = 0; i < count; ++i) assert.ok(read(350 + i).success);
  assert.deepEqual([priors, bodies], [0, 0]);
  const answers = Array.from({ length: count }, (_, i) => read(-5 - i));
  assert.deepEqual([priors, bodies], [count, count]);
  assert.ok(answers.every((answer) => answer.success && answer.warnings?.length === 1));
});
