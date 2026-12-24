import assert from "node:assert/strict";
import { test } from "vitest";

import { renameLeaders } from "./renameLeaders";

test("a coupling keeps its law under other names, and goes when one of its leaders is not there", (): void => {
  const name = (id: string): string | undefined => (id === "gone" ? undefined : `own.${id}`);
  assert.deepEqual(renameLeaders({ type: "ratio", id: "a", ratio: 2, reversible: true }, name), { type: "ratio", id: "own.a", ratio: 2, reversible: true });
  assert.equal(renameLeaders({ type: "ratio", id: "gone", ratio: 2 }, name), undefined);
  const table = [{ leader: 0, follower: 0 }, { leader: 1, follower: 3 }];
  assert.deepEqual(
    renameLeaders({ type: "sum", terms: [{ type: "ratio", id: "a", ratio: 2 }, { type: "table", id: "b", table }] }, name),
    { type: "sum", terms: [{ type: "ratio", id: "own.a", ratio: 2 }, { type: "table", id: "own.b", table }] },
  );
  assert.equal(renameLeaders({ type: "sum", terms: [{ type: "ratio", id: "a", ratio: 2 }, { type: "ratio", id: "gone", ratio: 1 }] }, name), undefined);
  const by = (times: string) => renameLeaders({ type: "sum", terms: [{ type: "ratio", id: "a", ratio: 2, times }] }, name);
  assert.deepEqual(by("b"), { type: "sum", terms: [{ type: "ratio", id: "own.a", ratio: 2, times: "own.b" }] });
  assert.equal(by("gone"), undefined);
});
