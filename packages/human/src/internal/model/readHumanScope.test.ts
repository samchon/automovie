import assert from "node:assert/strict";

import type { IAutoMovieCompilerOwner } from "@automovie/interface";
import { test } from "vitest";

import { readHumanScope } from "./readHumanScope";

test("nested wearers and cuts observe shadowing and explicit scope misses", (): void => {
  const scope: readonly IAutoMovieCompilerOwner[] = [
    { type: "dressing", id: "kit" }, { type: "layer", id: "top" },
  ];
  const reads: number[] = [];
  const members: Map<number, string> = new Map([[0, "root"]]);
  function read(owners: readonly IAutoMovieCompilerOwner[]): string | undefined {
    reads.push(owners.length);
    return members.get(owners.length);
  }
  assert.equal(readHumanScope(scope, undefined, read), "root");
  assert.deepEqual(reads.splice(0), [2, 1, 0]);
  members.set(1, "near");
  assert.equal(readHumanScope(scope, undefined, read), "near");
  assert.deepEqual(reads.splice(0), [2, 1]);
  assert.equal(readHumanScope(scope, scope, read), undefined);
  assert.equal(readHumanScope(scope, [], read), "root");
  assert.deepEqual(reads, [2, 0]);
});
