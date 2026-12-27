import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILoftPlace } from "./ILoftPlace";
import { turnLoftRim } from "./turnLoftRim";

/** Crossings on a rim that goes round a straight part of this girth, evenly apart. */
const COUNT: number = 24;
const GIRTH: number = 12;

const placeOf = (station: number, turn: number): ILoftPlace =>
  ({ at: [0, station, 0], normal: [1, 0, 0], distance: 0, rise: 0, cell: 0, station, turn, vertices: [0, 0, 0], shares: [1, 0, 0] });

/** The part unrolled: stations are lengths. */
const SLIDE: Parameters<typeof turnLoftRim>[0]["slide"] = {
  girth: () => GIRTH,
  slide: (along, turn, length, share) => placeOf(along + length, turn + share),
  between: (along, turn, to) => [to.station - along, to.turn - turn - Math.round(to.turn - turn)],
};

/** Places now of vertices beside the crossings of a level rim that stands at a height over each turn, by lengths along and round. */
function turnBy(heightOf: (turn: number) => number, stretch: number = 1): readonly ((along: number, round: number) => readonly [number, number])[] {
  const placeAt = (i: number): ILoftPlace => placeOf(heightOf((i + COUNT) % COUNT / COUNT), (i + COUNT) % COUNT / COUNT);
  return turnLoftRim({
    rim: { closed: true, ways: Array.from({ length: COUNT + 1 }, (_, i) => i * GIRTH / COUNT) }, slide: SLIDE, near: GIRTH / COUNT, stretch,
    lines: Array.from({ length: COUNT }, (_, i) => ({ station: 0, turn: i / COUNT })),
    at: (way) => {
      const low: number = Math.floor(way * COUNT / GIRTH);
      return { low: placeAt(low), high: placeAt(low + 1), share: way * COUNT / GIRTH - low };
    },
  }).map((change) => (along, round) => {
    const [length, share] = change([along, round / GIRTH]);
    return [length, share * GIRTH];
  });
}

const isNear = ([a, b]: readonly [number, number], [x, y]: readonly [number, number]): boolean => Math.abs(a - x) < 1e-9 && Math.abs(b - y) < 1e-9;

test("a rim that only moves along the part takes the vertices beside it along", (): void => {
  for (const change of turnBy(() => 5)) assert.ok(isNear(change(0.3, -0.4), [5.3, -0.4]));
});

test("a vertex off a rim turns with it and stays as far off, and one along it follows the rim", (): void => {
  // The first half rises by the girth over each length round, which is 45 degrees, and the second one falls.
  const changes = turnBy((turn) => GIRTH * Math.min(turn, 1 - turn));
  const [half, quarter]: [number, number] = [Math.sqrt(0.5), GIRTH / 4];
  assert.ok(isNear(changes[COUNT / 4]!(1, 0), [quarter + half, -half]));
  assert.ok(isNear(changes[COUNT / 4]!(0, 1), [quarter + 1, 1]));
  assert.ok(isNear(changes[3 * COUNT / 4]!(1, 0), [quarter + half, half]));
  assert.ok(isNear(changes[3 * COUNT / 4]!(0, 1), [quarter - 1, 1]));
});

test("a vertex past a bend of the rim goes round it instead of straight on", (): void => {
  const changes = turnBy((turn) => GIRTH * Math.min(turn, 1 - turn));
  // Two crossings before the top, by four of them along: as far down on the other side.
  assert.ok(isNear(changes[COUNT / 2 - 2]!(0, 4 * GIRTH / COUNT), [GIRTH * (COUNT / 2 - 2) / COUNT, 4 * GIRTH / COUNT]));
});

test("a vertex past the end of an open rim goes straight on", (): void => {
  const places: readonly ILoftPlace[] = [0, 1, 2].map((i) => placeOf(i * i, i / GIRTH));
  const [first] = turnLoftRim({
    rim: { closed: false, ways: [0, 1, 2] }, slide: SLIDE, near: 1, stretch: 1,
    lines: [0, 1, 2].map((i) => ({ station: 0, turn: i / GIRTH })),
    at: (way) => {
      const low: number = Math.min(1, Math.floor(way));
      return { low: places[low]!, high: places[low + 1]!, share: way - low };
    },
  });
  // The first edge rises by as much as it goes round.
  const [length, share] = first!([0, -1 / GIRTH]);
  assert.ok(isNear([length, share * GIRTH], [-Math.sqrt(0.5), -Math.sqrt(0.5)]));
});
