import type { IAutoMovieDesignIssue } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { validateIssue } from "./validateIssue";

const PRIMITIVES: ReadonlySet<string> = new Set(["wall-a"]);
const CANDIDATES: ReadonlySet<string> = new Set(["scale-50"]);

function paths(issue: IAutoMovieDesignIssue): string[] {
  const out = new AutoMovieEngineViolationCollector();
  validateIssue(issue, PRIMITIVES, CANDIDATES, "$input.issues[0]", out);
  return out.items.map((violation): string => violation.path);
}

void test("accepts subjects that resolve to a primitive or a candidate", (): void => {
  assert.deepEqual(paths({ detail: "scale unreadable", subjects: ["wall-a", "scale-50"] } as IAutoMovieDesignIssue), []);
});

void test("refuses a blank detail, no subjects, an unresolved and a repeated subject", (): void => {
  assert.deepEqual(paths({ detail: "", subjects: [] } as unknown as IAutoMovieDesignIssue), [
    "$input.issues[0].detail",
    "$input.issues[0].subjects",
  ]);
  assert.deepEqual(paths({ detail: "x", subjects: ["wall-a", "ghost", "wall-a"] } as IAutoMovieDesignIssue), [
    "$input.issues[0].subjects[1]",
    "$input.issues[0].subjects[2]",
  ]);
});
