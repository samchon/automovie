import assert from "node:assert/strict";
import { test } from "vitest";

import { openLaws } from "./openLaws";
import { scaled } from "./scaled";

type Dimension = "length" | "head" | "tip";

test("keeps the law of a size its author left open and drops the others", (): void => {
  const head = scaled<Dimension>(0.2, { dimension: "length" });
  const tip = scaled<Dimension>(0.1, { dimension: "length" });
  assert.deepEqual(
    openLaws<Dimension>({ length: 2, head: undefined, tip: 0.1 }, { head, tip }),
    { head },
  );
});
