import assert from "node:assert/strict";
import { test } from "vitest";

import { turnLoftRimStart } from "./turnLoftRimStart";

type Rim = Omit<Parameters<typeof turnLoftRimStart>[0], "observe">;

/** Crossings on the rim. */
const COUNT: number = 24;

/** A closed rim whose lines stand unevenly apart and turn on by the steps, with crossings that stood evenly and leaned aside. */
function rimOf(gaps: readonly number[], steps: readonly number[], aside: number, sense: 1 | -1): Rim {
  const add = (values: readonly number[]): number[] => values.reduce((all, v) => [...all, all.at(-1)! + v], [0]);
  const [reached, turned] = [add(gaps), add(steps)];
  return {
    reached,
    turns: turned.map((v) => sense * v / turned.at(-1)!),
    ways: Array.from({ length: COUNT }, (_, i) => reached.at(-1)! * i / COUNT),
    wishes: Array.from({ length: COUNT }, (_, i) => sense * (i / COUNT + aside + 0.02 * (i % 3))),
  };
}

/** Forty halvings of the whole rim, with a search among all lines for every crossing in each. */
function halve({ reached, turns, ways, wishes }: Rim, observe: () => void): number {
  const [whole, round]: [number, number] = [reached.at(-1)!, turns.at(-1)! - turns[0]!];
  const turnAt = (way: number): number => {
    const times: number = Math.floor(way / whole);
    const rest: number = way - times * whole;
    let [low, high]: [number, number] = [0, reached.length - 1];
    while (high - low > 1) {
      const middle: number = (low + high) >> 1;
      observe();
      if (reached[middle]! <= rest) low = middle;
      else high = middle;
    }
    const gap: number = reached[high]! - reached[low]!;
    const share: number = gap > 0 ? (rest - reached[low]!) / gap : 0;
    return turns[low]! + share * (turns[high]! - turns[low]!) + times * round;
  };
  let [low, high]: [number, number] = [-whole / 2, whole / 2];
  for (let halving: number = 0; halving < 40; ++halving) {
    const middle: number = (low + high) / 2;
    const sum: number = ways.reduce((all, way, i) => all + turnAt(middle + way) - wishes[i]!, 0);
    if (Math.sign(round) * sum < 0) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

const uneven = (lines: number): number[] => Array.from({ length: lines }, (_, i) => 1 + 0.9 * ((i * 7) % 11) / 11);
const forth = (lines: number): number[] => Array.from({ length: lines }, (_, i) => 1 + ((i * 5) % 13) / 13);

for (const [name, rim] of [
  ["that turns on everywhere", rimOf(uneven(64), forth(64), 0.13, 1)],
  ["that goes the other way round", rimOf(uneven(64), forth(64), -0.21, -1)],
  ["that turns back for a while", rimOf(uneven(64), forth(64).map((v, i) => (i > 20 && i < 28 ? -v : v)), 0.07, 1)],
  ["with two lines at one place", rimOf(uneven(64).map((v, i) => (i % 9 === 4 ? 0 : v)), forth(64), 0.3, 1)],
] as const)
  test(`a rim ${name} starts where forty halvings of it end`, () => {
    const [found, old] = [turnLoftRimStart(rim), halve(rim, () => {})];
    assert.ok(Math.abs(found - old) < 1e-9 * rim.reached.at(-1)!, `${found} instead of ${old}`);
  });

test("a rim whose crossings go neither way round already keeps its start", () => {
  const { reached, turns, ways } = rimOf(uneven(64), uneven(64), 0, 1);
  const start: number = turnLoftRimStart({ reached, turns, ways, wishes: ways.map((way) => way / reached.at(-1)!) });
  assert.ok(Math.abs(start) < 1e-12 * reached.at(-1)!, `${start}`);
});

test("a crossing is compared with lines as often as the square of their number of digits, not forty times that number", () => {
  for (const digits of [6, 8, 10]) {
    const lines: number = 1 << digits;
    const rim: Rim = rimOf(uneven(lines), forth(lines), 0.13, 1);
    let [now, before]: [number, number] = [0, 0];
    turnLoftRimStart({ ...rim, observe: () => ++now });
    halve(rim, () => ++before);
    // Three searches among three rounds, and one more digit less with each halving.
    const bound: number = COUNT * (3 * (digits + 2) + (digits + 2) * (digits + 3) / 2);
    assert.ok(now <= bound, `${now} comparisons among ${lines} lines instead of ${bound}`);
    assert.ok(before > bound, `forty searches take ${before}, no more than ${bound}`);
  }
});
