import type { IAutoMovieResolvedFrameFixed } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { countTouches } from "./countTouches";
import { touchKey } from "./touchKey";

const on = (body: number, link: number = 0): IAutoMovieResolvedFrameFixed => ({
  type: "fixed",
  body,
  link,
  site: -1,
  transform: TRIAL_ORIGIN,
});

describe("Rounds of touches", (): void => {
  test("two links count as one pair whichever of them comes first", (): void => {
    const touch = { meeting: "meets", a: on(0), b: on(12) };
    assert.equal(touchKey(touch), touchKey({ ...touch, a: on(12), b: on(0) }));
    const others = [
      { ...touch, meeting: "falls" },
      { ...touch, b: on(12, 1) },
      { ...touch, a: on(1), b: on(2) },
    ];
    assert.equal(new Set([touch, ...others].map(touchKey)).size, 4);
  });

  test("a round that is given back leaves the others and never falls below none", (): void => {
    const touch = { meeting: "meets", a: on(0), b: on(1) };
    const key: string = touchKey(touch);
    const begun: ReadonlyMap<string, number> = new Map([["seconds/2/0", 2]]);
    const twice = countTouches(begun, [touch, touch], 1);
    assert.equal(twice.get(key), 2);
    assert.equal(countTouches(twice, [touch], -1).get(key), 1);
    assert.equal(countTouches(begun, [touch], -1).get(key), 0);
    assert.equal(twice.get("seconds/2/0"), 2);
    assert.equal(countTouches(begun, [], 1), begun);
  });
});
