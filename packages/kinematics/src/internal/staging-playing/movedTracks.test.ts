import type {
  IAutoMovieResolvedFrameDerived,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { createDrive } from "../test/trial/createDrive";
import { momentAt } from "../test/trial/momentAt";
import { timeStaging } from "../test/trial/timeStaging";
import { movedTracks } from "./movedTracks";

type Track = AutoMovieKinematicsFrameReading.ITrack;
type Plan = Pick<AutoMovieKinematicsStepPlaying.ITimed, "staging" | "tracks">;

/** Where a body would be by its base alone. Each call makes another object, as each statement has. */
const based = (body: number): IAutoMovieResolvedFrameDerived => ({
  type: "derived", rule: { type: "base" } as IAutoMovieResolvedFrameDerived["rule"],
  of: [{ type: "fixed", body, link: 0, site: -1, transform: TRIAL_ORIGIN }],
  bodies: new Int32Array(0), statements: new Int32Array(0), moment: -1,
});

/** A way along X through some metres at some seconds. */
const goes = (...knots: readonly (readonly [second: number, metres: number])[]): IAutoMovieStagedCurve => ({
  kind: "place", width: 3, times: Float64Array.from(knots, ([second]) => second),
  coefficients: Float64Array.from(knots.slice(1).flatMap(([second, metres], piece) => {
    const [start, from] = knots[piece]!;
    return [from, (metres - from) / (second - start), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  })),
});

/** It goes along X from 0 m through one place at 2 s to another one at 4 s. */
const trackOf = (middle: number, last: number, end: number = 4): Track => ({
  frame: based(0), interval: { start: 0, end },
  place: goes([0, 0], [2, middle], [end, last]),
  attitude: { kind: "attitude", width: 4, times: Float64Array.of(0, end), coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0) },
});

const READS: number = 4;

/** The drive with a statement that reads the frame, behind as many that read none. */
const planOf = (tracks: readonly Track[], ahead: number = 0): Plan => {
  const added = Array.from({ length: ahead }, (_, index) => momentAt(`ahead ${index}`, 3));
  const { staging } = timeStaging(createDrive([...added, momentAt("reads", 3)]));
  const statements = staging.statements.map((one, number) => ({ ...one, frames: number === READS + ahead ? [based(0)] : [] }));
  return { staging: { ...staging, statements }, tracks };
};

describe("Statements that read a frame of another movement", (): void => {
  test("one is told when the frame has changed behind the second", (): void => {
    assert.deepEqual(movedTracks(planOf([trackOf(1, 2)]), planOf([trackOf(1, 3)]), 1), [READS]);
  });

  test("the same curves in other objects change nothing", (): void => {
    assert.deepEqual(movedTracks(planOf([trackOf(1, 2)]), planOf([trackOf(1, 2)]), 1), []);
  });

  test("the same track changes nothing, and its curves are not read", (): void => {
    const track: Track = { ...trackOf(1, 2), get place(): never { throw new Error("The curve is read."); } };
    assert.deepEqual(movedTracks(planOf([track]), planOf([track]), 1), []);
  });

  test("what differs only before the second counts for nothing", (): void => {
    const other: Track = trackOf(1, 2);
    const place: IAutoMovieStagedCurve = goes([0, -5], [2, 1], [4, 2]);
    assert.deepEqual(movedTracks(planOf([{ ...other, place }]), planOf([other]), 2), []);
    assert.deepEqual(movedTracks(planOf([{ ...other, place }]), planOf([other]), 1), [READS]);
  });

  test("a frame that is over by then counts for nothing, and one that lasts longer does", (): void => {
    assert.deepEqual(movedTracks(planOf([trackOf(1, 2)]), planOf([trackOf(1, 3)]), 4), []);
    assert.deepEqual(movedTracks(planOf([trackOf(1, 2, 3)]), planOf([trackOf(1, 2)]), 2.5), [READS]);
  });

  test("a frame that only the later plan knows is new", (): void => {
    assert.deepEqual(movedTracks(planOf([]), planOf([trackOf(1, 2)]), 1), [READS]);
    assert.deepEqual(movedTracks(planOf([trackOf(1, 2)]), planOf([]), 1), []);
  });

  test("a statement is found again under another number", (): void => {
    assert.deepEqual(movedTracks(planOf([trackOf(1, 2)]), planOf([trackOf(1, 2)], 2), 1), []);
    assert.deepEqual(movedTracks(planOf([trackOf(1, 2)]), planOf([trackOf(1, 3)], 2), 1), [READS + 2]);
  });

  test("signed-zero differences in track curves or end time invalidate behind the decision", (): void => {
    const positive: Track = trackOf(0, 0);
    const flippedCoeff: Track = {
      ...positive,
      place: {
        ...positive.place,
        coefficients: Float64Array.from(positive.place.coefficients, (value, index) => (index === 0 ? -0 : value)),
      },
    };
    const threePiece: Track = {
      ...positive,
      place: goes([0, 0], [1, 0], [2, 0], [4, 0]),
    };
    const flippedCutCoeff: Track = {
      ...threePiece,
      place: {
        ...threePiece.place,
        coefficients: Float64Array.from(threePiece.place.coefficients, (value, index) => (index === 24 ? -0 : value)),
      },
    };
    const flippedTime: Track = {
      ...positive,
      place: {
        ...positive.place,
        times: Float64Array.from(positive.place.times, (value, index) => (index === 0 ? -0 : value)),
      },
    };
    const zeroEnd: Track = {
      ...positive,
      interval: { start: -2, end: 0 },
      place: goes([-2, 0], [0, 0]),
    };
    const negZeroEnd: Track = {
      ...zeroEnd,
      interval: { start: -2, end: -0 },
    };
    assert.deepEqual(movedTracks(planOf([positive]), planOf([flippedCoeff]), 0), [READS]);
    assert.deepEqual(movedTracks(planOf([threePiece]), planOf([flippedCutCoeff]), 1), [READS]);
    assert.deepEqual(movedTracks(planOf([positive]), planOf([flippedTime]), 0), [READS]);
    assert.deepEqual(movedTracks(planOf([zeroEnd]), planOf([negZeroEnd]), -1), [READS]);
  });
});
