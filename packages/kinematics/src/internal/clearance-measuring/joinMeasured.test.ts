import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IPairLaw } from "../staging-reporting/IPairLaw";
import { joinMeasured } from "./joinMeasured";
import { spansBelow } from "./spansBelow";

test("matching worst samples on both sides of a knot do not say whether it separates the breaches", (): void => {
  function measure(shared: number): AutoMovieKinematicsClearanceMeasuring.IMeasured[] {
    const law: IPairLaw = {
      type: "solid" as const, statement: 13, gap: 0, slack: 0.001,
      isFirstInside: false, away: false, yields: null,
    };
    const observations: readonly (readonly [number, number, number, number])[] = [[0, 0.5, -0.02, shared], [0.5, 1, shared, -0.05]] as const;
    return observations.flatMap(([start, end, before, after]) => spansBelow({
      pair: { a: 0, b: 1, law }, seconds: [start, end], distances: Float64Array.of(before, after), missing: null,
    }, law.gap - law.slack).map((found) => ({
      away: false, yields: null, clearance: {
        ...found, a: { body: 0, link: 0 }, b: { body: 1, link: 0 },
        statement: law.statement, answer: "below" as const, gap: law.gap, missing: null,
      },
    })));
  }
  const one: AutoMovieKinematicsClearanceMeasuring.IMeasured[] = measure(-0.01);
  const two: AutoMovieKinematicsClearanceMeasuring.IMeasured[] = measure(0.01);
  function rows(list: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[]): (number | null)[][] {
    return list.map(({ clearance: { interval, worst, least } }) => [interval.start, interval.end, worst, least]);
  }
  assert.deepEqual(rows(one), rows(two));
  for (const reverse of [false, true]) {
    assert.deepEqual(rows(joinMeasured(reverse ? [...one].reverse() : one)), [[0, 1, 1, -0.05]]);
    assert.deepEqual(rows(joinMeasured(reverse ? [...two].reverse() : two)), rows(two));
  }
});

test("two breach brackets sharing a clear observation retain both minima and their order", (): void => {
  function measure(seconds: number[], depths: number[]): AutoMovieKinematicsClearanceMeasuring.IMeasured[] {
    const law: IPairLaw = {
      type: "solid" as const, statement: 4, gap: 0, slack: 0.001,
      isFirstInside: false, away: false, yields: null,
    };
    return spansBelow({
      pair: { a: 0, b: 1, law }, seconds, distances: Float64Array.from(depths), missing: null,
    }, law.gap - law.slack).map((entry) => ({
      away: false, yields: null,
      clearance: {
        ...entry, a: { body: 0, link: 0 }, b: { body: 1, link: 0 },
        statement: law.statement, answer: "below", gap: law.gap, missing: null,
      },
    }));
  }
  const separate: AutoMovieKinematicsClearanceMeasuring.IMeasured[] = measure([0, 0.5, 1], [-0.02, 0.01, -0.05]);
  const continuous: AutoMovieKinematicsClearanceMeasuring.IMeasured[] = [...measure([0, 0.5], [-0.02, -0.03]), ...measure([0.5, 1], [-0.03, -0.05])];
  function rows(input: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[]): (number | null)[][] {
    return input.map(({ clearance: { interval: { start, end }, worst, least } }) => [start, end, worst, least]);
  }
  const expected: number[][] = [[0, 0.5, 0, -0.02], [0.5, 1, 1, -0.05]];
  assert.deepEqual(rows(separate), expected);
  assert.deepEqual(rows(joinMeasured(continuous)), [[0, 1, 1, -0.05]]);
  assert.deepEqual(rows(joinMeasured(separate)), expected);
  assert.deepEqual(rows(joinMeasured([...separate].reverse())), expected);
});
