import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { chainCurves } from "../curve-writing/chainCurves";
import { lineCurve } from "../curve-writing/lineCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { tracksAt } from "./tracksAt";

const fixed = (body: number): IAutoMovieResolvedFrame => ({ type: "fixed", body, link: 0, site: -1, transform: TRIAL_ORIGIN });

/** A rule says here only of which kind it is, because nothing else of it is read. */
const made = (type: IAutoMovieResolvedFrameDerived["rule"]["type"], of: readonly IAutoMovieResolvedFrame[], moment: number = -1): IAutoMovieResolvedFrameDerived => ({
  type: "derived", rule: { type } as IAutoMovieResolvedFrameDerived["rule"], of, bodies: new Int32Array(0), statements: new Int32Array(0), moment,
});

/** Where a body would be by its base alone. Each call makes another object, as each statement has. */
const based = (body: number): IAutoMovieResolvedFrameDerived => made("base", [fixed(body)]);

/** It goes 1 m per second along X from 1 s to 2 s, and 3 m per second from then until 3 s. */
const TRACK: AutoMovieKinematicsFrameReading.ITrack = {
  frame: based(0),
  interval: { start: 1, end: 3 },
  place: chainCurves([lineCurve("place", 1, 2, [0, 0, 0], [1, 0, 0]), lineCurve("place", 2, 3, [1, 0, 0], [4, 0, 0])]),
  attitude: lineCurve("attitude", 1, 3, [0, 0, 0, 1], [0, 0, 0, 1]),
};

const read = (frame: IAutoMovieResolvedFrame, second: number, side: "left" | "right" = "right"): readonly (readonly [number, number])[] =>
  tracksAt([TRACK], [frame], second, side).map(({ at, velocity }) => [at.position.x, velocity!.linear.x] as const);

describe("A frame of another movement at one second", (): void => {
  test("it has its place there and its velocity on the side that is asked", (): void => {
    assert.deepEqual(read(based(0), 1.5), [[0.5, 1]]);
    assert.deepEqual([read(based(0), 2, "left"), read(based(0), 2, "right")], [[[1, 1]], [[1, 3]]]);
  });

  test("at its first and last second it has the velocity that it has inside", (): void => {
    assert.deepEqual([read(based(0), 1, "left"), read(based(0), 3, "right")], [[[0, 1]], [[4, 3]]]);
  });

  test("one inside of another frame is found, and the answer names the inner one", (): void => {
    const inner: IAutoMovieResolvedFrame = based(0);
    const outer = made("between", [inner, fixed(1)]);
    const [found, ...others] = tracksAt([TRACK], [outer], 1.5, "right");
    assert.ok(found !== undefined && others.length === 0);
    assert.equal(found.frame, inner);
  });

  test("one of another body, one outside of its time and one of another second have none", (): void => {
    assert.deepEqual([read(based(1), 1.5), read(based(0), 0.5), read(based(0), 3.5), read(made("held", [based(0)], 2), 1.5), read(made("delayed", [based(0)]), 1.5)], [[], [], [], [], []]);
  });
});
