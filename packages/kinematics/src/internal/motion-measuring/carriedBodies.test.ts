import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieStagedMotion,
  IAutoMovieStagedRelation,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { carriedBodies } from "./carriedBodies";

const interval: IAutoMovieMotionInterval = { start: 0, end: 2 };

function relation(from: number, to: number, lead: number = -1): IAutoMovieStagedRelation {
  function frame(body: number): IAutoMovieResolvedFrameFixed {
    return {
      type: "fixed", body, link: 0, site: -1, transform: TRIAL_ORIGIN,
    };
  }
  return {
    statement: { path: [`carry-${from}-${to}`], passes: [] },
    interval, a: frame(from), b: frame(to), lead,
  };
}

function motion(relations: readonly IAutoMovieStagedRelation[]): IAutoMovieStagedMotion {
  return {
    type: "staged-motion", staging: "carry", digest: "", interval, relations,
    bodies: [], orders: [], events: [], instants: [],
    curves: [{
      kind: "scalar", width: 1, times: Float64Array.of(0, 1, 2),
      coefficients: Float64Array.of(0, 1, 0, 0, 0, 0, 0, 0),
    }],
  };
}

test.each([32, 64])("carrying through %i reversed relations visits each destination once", (size: number): void => {
  const links: IAutoMovieStagedRelation[] = Array.from({ length: size }, (_: unknown, i: number): IAutoMovieStagedRelation => relation(i, i + 1));
  const expected: number[] = Array.from({ length: size + 1 }, (_: unknown, i: number): number => i);
  for (const order of [links, links.slice().reverse()]) {
    let checked: number = 0;
    const group: ReadonlySet<number> = carriedBodies(motion(order), (): boolean => {
      ++checked;
      return false;
    }, [0], 0.5, "right");
    assert.deepEqual([...group], expected);
    assert.equal(checked, size);
  }
});

test("carrying keeps statement order within each pass, including cycles, fixed bodies and cuts", (): void => {
  const staged: IAutoMovieStagedMotion = motion([
    relation(3, 4), relation(1, 3), relation(3, 5), relation(2, 6),
    relation(6, 0), relation(0, 2), relation(0, 1, 0), relation(5, 7),
    relation(7, 8), { ...relation(0, 9), interval: { start: 1, end: 2 } },
  ]);
  function read(second: number, side: "left" | "right", start: number = 0): number[] {
    return [...carriedBodies(staged, (body: number): boolean => body === 7, [start], second, side)];
  }
  assert.deepEqual(read(1, "right"), [0, 2, 9, 6]);
  assert.deepEqual(read(1, "left"), [0, 2, 1, 3, 5, 6, 4]);
  assert.deepEqual(read(0.5, "right"), [0, 2, 1, 3, 5, 6, 4]);
  assert.deepEqual(read(1, "left", 1), [1, 3, 5, 4]);
  assert.deepEqual(read(0.5, "right", 1), [1, 3, 5, 0, 4, 2, 6]);
  assert.deepEqual(read(1, "right", 1), [1, 3, 5, 0, 9, 4, 2, 6]);
});
