import type { IAutoMovieMotionHumanForce } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareWithin } from "./prepareWithin";

const at = { type: "region" as const, region: "mouth" as const };
const ZERO = { x: 0, y: 0, z: 0 };
const kick = (subject: string, time: number): IAutoMovieMotionHumanForce => ({ kind: "impulse", subject, at, time, impulse: ZERO });
const push = (subject: string, start: number, end: number): IAutoMovieMotionHumanForce => ({
  kind: "sustained",
  subject,
  at,
  start,
  end,
  force: { type: "constant", value: ZERO },
});

describe("prepareWithin", () => {
  const atStart = kick("a", 1);
  const atEnd = kick("a", 2);
  const before = push("a", 0, 1);
  const across = push("a", 1.5, 3);
  const other = push("b", 0, 9);
  const within = prepareWithin([atStart, atEnd, before, across, other], "a");

  test("keeps only the person's forces, in the order given", () => {
    assert.deepEqual(within(0, 9), [atStart, atEnd, before, across]);
  });

  test("holds a span's start and not its end, for impulses and sustained forces", () => {
    assert.deepEqual(within(1, 2), [atStart, across]);
    assert.deepEqual(within(2, 3), [atEnd, across]);
  });

  test("reads the sustained forces active at one second for equal endpoints", () => {
    assert.deepEqual(within(1.5, 1.5), [across]);
    assert.deepEqual(within(1, 1), []);
    assert.deepEqual(within(0, 0), [before]);
  });
});
