import assert from "node:assert/strict";
import { test } from "vitest";

import { digest } from "../content";
import { createLayoutSample } from "./createLayoutSample";
import { describeLayout } from "./describeLayout";

test("the form of stored bytes changes with each thing that the sample holds", (): void => {
  assert.equal(describeLayout(), describeLayout());
  const sample = createLayoutSample();
  const others: string[] = Object.keys(sample).map((name) =>
    digest(Object.fromEntries(Object.entries(sample).filter(([key]) => key !== name))));
  const { arrays } = sample;
  assert.ok(Array.isArray(arrays));
  for (let i: number = 0; i < arrays.length; ++i)
    others.push(digest({ ...sample, arrays: arrays.filter((_, index) => index !== i) }));
  assert.equal(new Set([describeLayout(), ...others]).size, 1 + others.length);
});
