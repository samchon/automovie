import type { AutoMoviePhysicsInfluencePreparing } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { joinLaws } from "./joinLaws";

type IFrame = AutoMoviePhysicsInfluencePreparing.IFrame;

describe("Influences on bodies that fly as one", (): void => {
  const on = (body: number, link: number): IFrame => ({ type: "link", body, link, at: TRIAL_ORIGIN });
  const base = { statement: 7, during: { start: 0, end: 1 }, size: null };
  const bodies = [{ body: 4, links: 3 }, { body: 9, links: 2 }];
  const pull = { ...base, type: "field", even: { x: 0, y: 1, z: 0 }, central: 0 } as const;

  test("a frame on a carried body lies on the links behind those of the carrier", (): void => {
    const force = { ...base, type: "force", force: { x: 1, y: 0, z: 0 }, moment: null } as const;
    assert.deepEqual(joinLaws([{ ...force, at: on(9, 1), in: on(4, 2) }], bodies), [{ ...force, at: on(4, 4), in: on(4, 2) }]);
    // A frame on something that does not fly along stays.
    assert.deepEqual(joinLaws([{ ...force, at: on(9, 0), in: on(5, 0) }], bodies), [{ ...force, at: on(4, 3), in: on(5, 0) }]);
  });

  test("what reaches one of them reaches its links alone", (): void => {
    assert.deepEqual(joinLaws([{ ...pull, on: [4, 9], in: on(9, 0) }], bodies), [{ ...pull, on: [4], in: on(4, 3) }]);
    assert.deepEqual(joinLaws([{ ...pull, on: [9], in: on(4, 0) }], bodies), [
      { ...pull, on: [4], in: on(4, 0), only: [{ body: 4, link: 3, solids: null }, { body: 4, link: 4, solids: null }] },
    ]);
    const only = [{ body: 9, link: 1, solids: [0] }, { body: 4, link: null, solids: null }];
    assert.deepEqual(joinLaws([{ ...pull, on: [4, 9], only, in: on(4, 0) }], bodies), [
      { ...pull, on: [4], in: on(4, 0), only: [...[0, 1, 2].map((link) => ({ body: 4, link, solids: null })), { body: 4, link: 4, solids: [0] }] },
    ]);
  });

  test("a body that flies alone keeps its influences", (): void => {
    const laws = [{ ...pull, on: [4], in: on(4, 0) }];
    assert.equal(joinLaws(laws, bodies.slice(0, 1)), laws);
  });

  test("O2: joinLaws computes link offsets in one linear pass over bodies", (): void => {
    const count: number = 24;
    let linkReads: number = 0;
    const many = Array.from({ length: count }, (_, i) => ({
      body: i,
      get links(): number {
        ++linkReads;
        return 2;
      },
    }));
    const joined = joinLaws([{ ...pull, on: [0, count - 1], in: on(count - 1, 1) }], many);
    assert.equal(joined.length, 1);
    assert.deepEqual(joined[0]!.type === "field" ? joined[0]!.in : null, on(0, 2 * (count - 1) + 1));
    // One pass for prefix offsets + at most one read per reached body (not O(count^2)).
    assert.ok(linkReads <= 2 * count, `expected <= ${2 * count} link reads, got ${linkReads}`);
  });
});
