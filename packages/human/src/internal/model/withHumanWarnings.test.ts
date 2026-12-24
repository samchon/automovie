import type { IAutoMovieResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFinding } from "./humanFinding";
import { withHumanWarnings } from "./withHumanWarnings";

type IFound = ReturnType<typeof humanFinding>;

test("the warnings of a preparation come before those of what was made from it", (): void => {
  const [first, second]: IFound[] = ["jaw", "skin"].map((name) =>
    ({ ...humanFinding("human.skin", "reference", [name], name, name), severity: "warning" }));
  const made: IAutoMovieResult<number, IFound, null> = { success: true, value: 1, warnings: [second!] };
  assert.deepEqual(withHumanWarnings([first!], made), { success: true, value: 1, warnings: [first, second] });
  assert.deepEqual(withHumanWarnings<number, IFound, null>([first!], { success: true, value: 1 }).warnings, [first]);
  const failed: IAutoMovieResult<number, IFound, null> = { success: false, value: null, errors: [second!] };
  assert.deepEqual(withHumanWarnings([first!], failed), { ...failed, warnings: [first] });
  for (const none of [undefined, []]) assert.equal(withHumanWarnings(none, made), made);
});
