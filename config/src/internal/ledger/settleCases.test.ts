import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ICaseStep } from "./ICaseStep";
import type { IUnitRow } from "./IUnitRow";
import { settleCases } from "./settleCases";

const FILE: string = "src/play.test.ts";
const REASON: string = "stopped";

/** A file with two named tests, in the given states. */
function rows(first: IUnitRow["state"], second: IUnitRow["state"]): IUnitRow[] {
  return [
    { file: FILE, state: "not run" },
    { file: "src/other.test.ts", id: "9", test: "waits", state: "not run" },
    { file: FILE, id: "1", test: "walks", state: "not run" },
    { file: FILE, id: "2", test: "walks", state: "not run" },
    { file: FILE, id: "1", test: "walks", state: first },
    { file: FILE, id: "2", test: "walks", state: second },
  ];
}

function step(test?: Pick<ICaseStep, "id" | "test">): ICaseStep {
  return { file: FILE, ...test, limitMs: 10, startedMs: 0, pid: 1 };
}

describe("the verdicts a stopped worker leaves", () => {
  test("fail the open test alone while its file still has one of the same name", () => {
    assert.deepEqual(
      settleCases(
        rows("not run", "not run"),
        step({ id: "1", test: "walks" }),
        REASON,
        "failed",
      ),
      [{ file: FILE, id: "1", test: "walks", state: "failed", reason: REASON }],
    );
  });

  test("fail the file with its last open test", () => {
    assert.deepEqual(
      settleCases(
        rows("passed", "not run"),
        step({ id: "2", test: "walks" }),
        REASON,
        "failed",
      ),
      [
        { file: FILE, id: "2", test: "walks", state: "failed", reason: REASON },
        { file: FILE, state: "failed" },
      ],
    );
  });

  test("fail the file whose own work was open, and pass none of its tests", () => {
    assert.deepEqual(
      settleCases(rows("passed", "not run"), step(), REASON, "failed"),
      [{ file: FILE, state: "failed", reason: REASON }],
    );
  });

  test("keep a case stopped at its limit apart from a failed one", () => {
    assert.deepEqual(
      settleCases(
        rows("passed", "not run"),
        step({ id: "2", test: "walks" }),
        REASON,
        "not finished",
      ),
      [
        {
          file: FILE,
          id: "2",
          test: "walks",
          state: "not finished",
          reason: REASON,
        },
        { file: FILE, state: "failed" },
      ],
    );
  });

  test("add nothing to work that had ended or never began", () => {
    assert.deepEqual(
      settleCases(
        rows("passed", "not run"),
        step({ id: "1", test: "walks" }),
        REASON,
        "failed",
      ),
      [],
    );
    assert.deepEqual(
      settleCases(
        [...rows("passed", "passed"), { file: FILE, state: "passed" }],
        step(),
        REASON,
        "failed",
      ),
      [],
    );
    assert.deepEqual(
      settleCases(rows("not run", "not run"), undefined, REASON, "failed"),
      [],
    );
  });
});
