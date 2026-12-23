import type { IAutoMovieResolvedSpan } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { raiseBoom } from "../internal/test/raiseBoom";
import { AutoMovieKinematicsBaseChecking } from "./AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsSpanWidening } from "./AutoMovieKinematicsSpanWidening";

describe("A correction with more room", (): void => {
  test("each step holds the one before, and the steps end", (): void => {
    const movement = raiseBoom(60);
    const { violations, spans } = acceptStaged(AutoMovieKinematicsBaseChecking.check(movement));
    let span: IAutoMovieResolvedSpan | null = spans[0] ?? null;
    assert.ok(span);
    let steps = 0;
    while (span) {
      const before: IAutoMovieResolvedSpan = span;
      span = acceptStaged(AutoMovieKinematicsSpanWidening.widen({
        staging: movement.staging, reads: movement.reads, span: before, violations, against: violations.map((one) => one.of),
      })).span;
      if (!span) break;
      const after: IAutoMovieResolvedSpan = span;
      const size = (one: IAutoMovieResolvedSpan): number =>
        one.unknowns.reduce((sum, unknown) => sum + unknown.coordinates.length + (unknown.root ? 6 : 0), 0) + one.seconds.length + one.interval.end - one.interval.start;
      assert.ok(size(after) > size(before));
      for (const one of before.unknowns)
        for (const coordinate of one.coordinates)
          assert.ok(after.unknowns.some((other) => other.body === one.body && other.coordinates.includes(coordinate)));
      assert.ok(before.seconds.every((second) => after.seconds.includes(second)));
      steps += 1;
      assert.ok(steps < 60);
    }
  });
});
