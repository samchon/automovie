import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { coverTime } from "../curve-writing/coverTime";
import { layJoints } from "../loose-running/layJoints";
import { cutPieces } from "./cutPieces";
import { followPieces } from "./followPieces";
import { layRuns } from "./layRuns";

/** A place that goes along X by a metre in every second, 0 at the second 0. */
const along = (start: number, end: number): IAutoMovieStagedCurve => ({
  kind: "place", width: 3, times: Float64Array.of(start, end), coefficients: Float64Array.of(start, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0),
});
const upright = (start: number, end: number): IAutoMovieStagedCurve => ({
  kind: "attitude", width: 4, times: Float64Array.of(start, end), coefficients: Float64Array.from({ length: 16 }, (_, index) => (index === 12 ? 1 : 0)),
});

const entry = (start: number, end: number, rest: Partial<IAutoMovieResolvedPieces> = {}): IAutoMovieResolvedPieces => ({
  body: 0, interval: { start, end }, holder: -1, place: along(start, end), attitude: upright(start, end), coordinates: [null, null], still: new Float64Array(2), ...rest,
});
const off = (start: number, end: number): Pick<IAutoMovieResolvedPieces, "parted"> => ({
  parted: [{ link: 1, place: along(start, end), attitude: upright(start, end) }],
});

/** When the link is off in each entry, and where it is at the begin and at the end of that. */
const read = (entries: readonly IAutoMovieResolvedPieces[]) =>
  entries.map(({ parted }) =>
    (parted ?? []).map(({ link, place }) => {
      const [from, to] = [place.times[0]!, place.times.at(-1)!];
      return [link, from, to, coverTime.valuesAt(place, from, "right")[0], coverTime.valuesAt(place, to, "left")[0]];
    }),
  );

describe("A link that came off its body", (): void => {
  // It comes off at 1 s in the first run, and the last run ends a second before the body does.
  const runs = [{ pieces: [entry(0, 2, off(1, 2))] }, { pieces: [entry(2, 3, off(2, 3))] }];

  test("is off from that second on, and stays off behind the last run", (): void => {
    assert.deepEqual(read(layRuns([entry(0, 4)], runs)), [[[1, 1, 2, 1, 2]], [[1, 2, 3, 2, 3]], [[1, 3, 4, 3, 3]]]);
  });

  test("is off for what hangs on the joints too", (): void => {
    const moved = runs.map(({ pieces }) => ({ run: { pieces: pieces.map((one) => ({ ...one, coordinates: [along(one.interval.start, one.interval.end), null] })) } }));
    assert.deepEqual(read(layJoints([entry(0, 4)], moved as unknown as Parameters<typeof layJoints>[1])), [[[1, 1, 4, 1, 3]]]);
  });

  test("goes with the curves where these are cut and joined", (): void => {
    const whole = entry(0, 4, off(1, 4));
    const [front, middle, behind] = [[0, 1], [0, 2], [2, 4]].map(([start, end]) => cutPieces(whole, { start: start!, end: end! }));
    assert.deepEqual(read([front!, middle!, behind!]), [[], [[1, 1, 2, 1, 2]], [[1, 2, 4, 2, 4]]]);
    assert.deepEqual(read([followPieces(middle!, behind!)]), [[[1, 1, 4, 1, 4]]]);
    assert.deepEqual(read([followPieces(middle!, entry(2, 4))]), [[[1, 1, 4, 1, 2]]]);
  });
});

test("each overlay is indexed once and covers only its own body in input order", (): void => {
  for (const count of [2, 32]) {
    let visits = 0;
    const pieces = Array.from({ length: count }, (_, body) => entry(0, 2, { body }));
    const runs = pieces.map(({ body }) => ({
      pieces: [{
        ...entry(1, 2, { ...off(1, 2) }),
        get body() {
          ++visits;
          return body;
        },
      }],
    })).reverse();
    const result = layRuns(pieces, runs);
    assert.equal(visits, count);
    assert.deepEqual(result.map((one) => one.body), pieces.flatMap(({ body }) => [body, body]));
    assert.deepEqual(read(result), pieces.flatMap(() => [[], [[1, 1, 2, 1, 2]]]));
  }
});

test("a row of disjoint runs is visited linearly even if supplied backwards", (): void => {
  for (const count of [32, 64]) {
    let visits = 0;
    const pieces = Array.from({ length: count }, (_, start) => ({
      ...entry(start, start + 1, { holder: start }),
      get interval() {
        ++visits;
        return { start, end: start + 1 };
      },
    })).reverse();
    const answer = layRuns([entry(0, count)], [{ pieces }]);
    assert.deepEqual(answer.map(({ holder }) => holder), Array.from({ length: count }, (_, i) => i));
    assert.ok(visits <= count * 5, String(visits));
    const last = entry(0, count, { holder: count });
    assert.ok(layRuns([entry(0, count)], [{ pieces: [...pieces, last] }]).every(({ holder }) => holder === count));
    assert.equal(layRuns([entry(1, 1)], [{ pieces }])[0]!.holder, 0);
  }
});
