import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { humanPursuitSweeps } from "./humanPursuitSweeps";

describe("humanPursuitSweeps", () => {
  test("windows one look on each stop from its anchor's start to its end", () => {
    assert.deepEqual(
      humanPursuitSweeps(3).map(({ start, end }) => [start, end]),
      [0, 1, 2].map((i: number) => [{ of: `search${i}` }, { of: `search${i}`, event: "end" }]),
    );
  });

  test("anchors the looks and names their layers by the search's name", () => {
    const [sweep] = humanPursuitSweeps(1, "look", 1);
    assert.deepEqual([sweep!.start, sweep!.end], [{ of: "look0" }, { of: "look0", event: "end" }]);
    assert.equal(sweep!.layer({ start: 1, end: 2 }).name, "lookLook0");
  });

  test("schedules nothing for a search of no stops", () => {
    assert.deepEqual(humanPursuitSweeps(0), []);
  });
});
