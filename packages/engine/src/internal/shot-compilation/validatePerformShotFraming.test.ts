import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validatePerformShotFraming } from "./validatePerformShotFraming";

function check(framing: unknown, move: unknown) {
  const items: [unknown, unknown][] = [];
  const out = { push: (_: unknown, path: unknown, __: unknown, value: unknown): void => void items.push([path, value]) };
  const result = validatePerformShotFraming(out as unknown as IAutoMovieViolationAppendSink, "$c", framing, move);
  return { items, result };
}

describe("validatePerformShotFraming", (): void => {
  test("a known framing and move are usable", (): void => {
    assert.deepEqual(check("close", "static"), { items: [], result: { framed: true, moved: true } });
  });

  test("each unknown word is reported and marks its half unusable", (): void => {
    assert.deepEqual(check("huge", "static"), { items: [["$c.framing", "huge"]], result: { framed: false, moved: true } });
    assert.deepEqual(check("wide", 3), { items: [["$c.move", 3]], result: { framed: true, moved: false } });
  });
});
