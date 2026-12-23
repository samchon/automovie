import assert from "node:assert/strict";
import { test } from "vitest";

import { digestContent } from "./digestContent";

test("digests equal values alike whatever holds them, and any other number apart", (): void => {
  const plain = { times: [0, 1.5], nodes: [{ id: "a", at: -0 }] };
  const typed = { nodes: [{ at: 0, id: "a" }], times: Float64Array.of(-0, 1.5) };
  assert.equal(digestContent(typed), digestContent(plain));
  assert.notEqual(
    digestContent({ ...plain, times: [0, 1.5 + Number.EPSILON] }),
    digestContent(plain),
  );
  assert.notEqual(digestContent({ ...plain, times: [] }), digestContent(plain));
});
