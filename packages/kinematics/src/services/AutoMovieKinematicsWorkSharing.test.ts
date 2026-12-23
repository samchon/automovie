import type { IAutoMovieResolvedSpan } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { raiseBoom } from "../internal/test/raiseBoom";
import { AutoMovieKinematicsWorkSharing } from "./AutoMovieKinematicsWorkSharing";

describe("Work that is the same", (): void => {
  test("a span that comes again is taken over, another one is not", (): void => {
    const { staging, pieces } = raiseBoom(60);
    const span: IAutoMovieResolvedSpan = {
      interval: { start: 1, end: 5 }, violated: { start: 2, end: 4 }, violations: Int32Array.of(0), statements: new Int32Array(),
      unknowns: [{ body: 1, root: false, coordinates: Int32Array.of(1) }], seconds: Float64Array.of(3), worst: 3, rung: 0, price: 1,
    };
    const other: IAutoMovieResolvedSpan = { ...span, seconds: Float64Array.of(2.5), worst: 2.5 };
    const sources = acceptStaged(AutoMovieKinematicsWorkSharing.share({ staging, pieces, spans: [span, span, other] }));
    assert.equal(sources[0]?.type, "own");
    assert.ok(sources[1]?.type === "copy" && sources[1].span === 0 && Math.abs(sources[1].later) < 1e-9);
    assert.equal(sources[2]?.type, "own");
  });
});
