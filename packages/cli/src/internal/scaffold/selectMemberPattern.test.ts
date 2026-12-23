import assert from "node:assert/strict";
import { test } from "vitest";

import { selectMemberPattern } from "./selectMemberPattern";

test("adds a member only when no pattern covers it", (): void => {
  const patterns: string[] = ["films/*", "./ads/**/", "!ads/old"];
  for (const member of ["films/rain", "ads/a/b"])
    assert.equal(selectMemberPattern(patterns, member), null, member);
  for (const member of ["rain", "films/a/b", "다큐/비"])
    assert.equal(selectMemberPattern(patterns, member), member);
});

test("refuses a member the list excludes or cannot spell", (): void => {
  assert.throws(
    (): string | null => selectMemberPattern(["ads/*", "!ads/old"], "ads/old"),
    /excludes ads\/old with "!ads\/old"/u,
  );
  assert.throws(
    (): string | null => selectMemberPattern([], "films/{a}"),
    /cannot be written/u,
  );
  assert.equal(selectMemberPattern(["films/*"], "films/{a}"), null);
});
