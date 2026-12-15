import type { IAutoMovieIntent, IAutoMovieScheduleEntry } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { findPlacedIntent } from "./findPlacedIntent";

test("only the new suffix through the first matching intent is read", (): void => {
  const target: IAutoMovieIntent = { subject: "actor", capability: "step" };
  const entries: IAutoMovieScheduleEntry[] = [];
  const reads: number[] = [];
  for (let index: number = 0; index < 5; ++index) {
    const entry: IAutoMovieScheduleEntry = {
      index,
      subject: target.subject,
      intent: index === 2 ? { ...target } : target,
      start: index,
      end: index + 1,
    };
    Object.defineProperty(entries, index, {
      get(): IAutoMovieScheduleEntry {
        reads.push(index);
        return entry;
      },
    });
  }
  assert.equal(findPlacedIntent(entries, 2, target)?.index, 3);
  assert.deepEqual(reads, [2, 3]);
  assert.equal(findPlacedIntent(entries, 2, undefined), undefined);
  assert.equal(findPlacedIntent(entries, 5, target), undefined);
  assert.deepEqual(reads, [2, 3]);
});
