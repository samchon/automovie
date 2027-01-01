import type { IAutoMovieResolvedBody, IAutoMovieResolvedPieces, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { joinCoordinates } from "./joinCoordinates";

/** Four coordinates: one never stated, one that jumps, one that moves and one whose curve stands still. */
const BODY = {
  id: "one", rig: { coordinates: ["rests", "jumps", "moves", "stays"].map((of) => ({ of, axis: null })) },
} as unknown as IAutoMovieResolvedBody;

const lineOf = (start: number, value: number, rate: number): IAutoMovieStagedCurve =>
  ({ kind: "scalar", width: 1, times: Float64Array.of(start, start + 1), coefficients: Float64Array.of(value, rate, 0, 0) });

const entryOf = (start: number, still: readonly number[], coordinates: readonly (IAutoMovieStagedCurve | null)[]): IAutoMovieResolvedPieces =>
  ({ body: 0, interval: { start, end: start + 1 }, holder: -1, place: null, attitude: null, coordinates, still: Float64Array.from(still) });

const ENTRIES: readonly IAutoMovieResolvedPieces[] = [
  entryOf(0, [7, 1, 0, 0], [null, null, lineOf(0, 0, 3), lineOf(0, 5, 0)]),
  entryOf(1, [7, 2, 3, 5], [null, null, null, null]),
];

test("only a coordinate that moves or jumps gets a curve, and any other one its value", (): void => {
  const { curves, still } = joinCoordinates(BODY, ENTRIES, ({ reason }) => assert.fail(reason));
  assert.deepEqual(curves.map((curve) => curve !== null), [false, true, true, false]);
  assert.deepEqual([...still], [7, 0, 0, 5]);
  assert.deepEqual(joinCoordinates(BODY, [], () => assert.fail()), { curves: [null, null, null, null], still: new Float64Array(4) });
});

test("equal adjacent curves keep the whole clock until one contribution changes", () => {
  const line = { ...lineOf(0, 0, 3), times: Float64Array.of(0, 2) };
  const join = (next: IAutoMovieStagedCurve, findings: string[]) =>
    joinCoordinates(BODY, [line, next].map((curve, index) =>
      entryOf(index, [0, 0, 0, 0], [null, null, curve, null])),
    ({ kind }) => findings.push(kind)).curves[2]!;
  const findings: string[] = [];
  assert.deepEqual(join(structuredClone(line), findings), line);
  assert.deepEqual(findings, []);
  const changed = join(lineOf(1, 3, -1), findings);
  assert.deepEqual(findings, ["conflict"]);
  assert.deepEqual([...changed.times], [0, 1, 2]);
  assert.deepEqual([...changed.coefficients], [0, 3, 0, 0, 3, -1, 0, 0]);
});

test("no curve is made for a coordinate that stands", (): void => {
  /** How often the interval of an entry is asked, which only a curve needs. */
  const asked = (coordinate: number): number => {
    let count: number = 0;
    const own = { id: "one", rig: { coordinates: [BODY.rig.coordinates[coordinate]] } } as unknown as IAutoMovieResolvedBody;
    joinCoordinates(own, ENTRIES.map((entry) => ({
      ...entry, coordinates: [entry.coordinates[coordinate]!], still: Float64Array.of(entry.still[coordinate]!),
      get interval(): IAutoMovieResolvedPieces["interval"] {
        ++count;
        return entry.interval;
      },
    })), () => undefined);
    return count;
  };
  assert.equal(asked(0), 0);
  assert.ok(asked(1) > 0);
});

test("the two zeros are different numbers here, because the bits of a value are kept", (): void => {
  const { curves, still } = joinCoordinates(BODY, [entryOf(0, [-0, 0, 0, 0], [null, null, null, null]), entryOf(1, [-0, 0, 0, 0], [null, null, null, null])], () => undefined);
  assert.ok(curves.every((curve) => curve === null));
  assert.ok(Object.is(still[0], -0) && Object.is(still[1], 0));
});
