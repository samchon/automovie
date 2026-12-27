import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath as M } from "../../math/algebra/AutoMovieGeometryMath";
import type { ILoftPlace } from "./ILoftPlace";
import type { ILoftRimOffset } from "./ILoftRimOffset";
import { orderLoftRim } from "./orderLoftRim";
import { stretchLoftRim } from "./stretchLoftRim";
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
function turnBy(heightOf: (turn: number) => number, source: number = GIRTH): readonly ((along: number, round: number) => readonly [number, number])[] {
  const placeAt = (i: number): ILoftPlace => placeOf(heightOf((i + COUNT) % COUNT / COUNT), (i + COUNT) % COUNT / COUNT);
  return turnLoftRim({
    rim: { closed: true, ways: Array.from({ length: COUNT + 1 }, (_, i) => i * source / COUNT) }, slide: SLIDE, near: source / COUNT, stretch: GIRTH / source,
    lines: Array.from({ length: COUNT }, (_, i) => ({ station: 0, turn: i / COUNT })),
    at: (way) => {
      const low: number = Math.floor(way * COUNT / source);
      return { low: placeAt(low), high: placeAt(low + 1), share: way * COUNT / source - low };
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

test("resizing a cylinder preserves the turns on both sides of every crossing", (): void => {
  for (const source of [GIRTH / 2, GIRTH * 2])
    for (const change of turnBy(() => 5, source))
      for (const round of [-GIRTH / COUNT, GIRTH / COUNT])
        assert.ok(isNear(change(0.3, round), [5.3, round]));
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

test("a retraced rim takes a neighbour continuously from rest through motion in either direction", () => {
  const radius = GIRTH / (2 * Math.PI);
  const on = (turn: number, y: number): [number, number, number] =>
    [radius * M.cos(2 * Math.PI * turn), y, radius * M.sin(2 * Math.PI * turn)];
  const walk = Array.from({ length: COUNT }, (_, i) => i);
  const points = walk.map((i) => on(i / COUNT, 0));
  walk.splice(4, 2, 5, 4);
  const ordered = orderLoftRim(walk, (i) => i / COUNT, points, 0.01, () => 0);
  assert.ok(ordered.every((id, i) => id === i));
  const chord = 2 * radius * M.sin(Math.PI / COUNT);
  const rim = { closed: true, ways: Array.from({ length: COUNT + 1 }, (_, i) => i * chord) };
  const lines = ordered.map((id) => ({ station: 0, turn: id / COUNT }));
  for (const height of [0, 1e-7, -1e-7, 2e-7, -2e-7, 0.05, -0.05, 1]) {
    let reads = 0;
    const found = stretchLoftRim({
      rim, far: 1,
      lines: lines.map(({ turn }) => ({ along: 0, turn, cell: 0, met: null })),
      same: (meeting) => meeting.at[1] === 0,
      leave: (_, turn) => {
        ++reads;
        const place = placeOf(height, turn);
        return { at: on(turn, height), places: [place, place] };
      },
    });
    assert.ok(found);
    assert.equal(found.still, height === 0);
    assert.equal(reads, COUNT);
    const turns = turnLoftRim({
      rim, lines, slide: SLIDE, near: 1, stretch: found.stretch,
      at: (way) => {
        const { low, high, share } = found.at(way);
        return { low: low.places[0], high: high.places[0], share };
      },
    });
    for (const follow of turns) for (const offset of [-0.3, 0.3])
      assert.ok(isNear(follow([0.2, offset / GIRTH]), [height + 0.2, offset / GIRTH]));
    assert.equal(reads, COUNT);
  }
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

test("a reversed rim chord keeps the signed offset on the exposed side of both skins", () => {
  // At the crossing the chord has tangent (-4/5,-3/5), hence left
  // direction (3/5,-4/5). With an axial speed of two its separation
  // has the opposite sign to the one given by a pair of unit axes.
  const follow = (a: number, b: number, length: number) => {
    const lines = Array.from({ length: COUNT }, (_, i) => ({ station: 0, turn: i / COUNT }));
    const changes = turnLoftRim({
      rim: { closed: true, ways: Array.from({ length: COUNT + 1 }, (_, i) => i * GIRTH / COUNT) },
      lines, slide: SLIDE, near: 1, stretch: 1, precision: 0.01,
      at: (way) => {
        const place = placeOf(-0.8 * way, -0.6 * way / GIRTH);
        return { low: place, high: place, share: 0, across: [a, b * GIRTH] };
      },
    });
    const [x, turn] = changes[0]!([length, 0]);
    return [x, turn * GIRTH] as const;
  };
  for (const off of [-1, 1]) {
    assert.ok(isNear(follow(-2, -1, -off), [0.28 * off, -0.96 * off]));
    assert.ok(isNear(follow(2, 1, -off), [0.6 * off, -0.8 * off]));
    for (const slope of [-1e-8, 0, 1e-8])
      assert.ok(isNear(follow(slope, 0, -off), [0.6 * off, -0.8 * off]));
    for (const slope of [0.02 - 1e-12, 0.02, 0.02 + 1e-12])
      assert.ok(isNear(follow(-slope, 0, -off), [-0.6 * off, -0.8 * off]));
  }
});

test("a reversed rim chord reports the length and area at tangency and at 135 degrees", () => {
  // In the chart x=0 take the second skin x=k(s-f(v)), with
  // f(v)=lambda*v*(1-v*v). A retrace encounters v=1,0,-1, all
  // at s=0. The normal at v=0 is proportional to (1,-k,k*lambda).
  // With the first k the transverse reflection loses all length.
  // With the second it becomes parallel to the chord, but the
  // right-hand bracket through v=-1/2 has a different tangent.
  const least: number = 0.02;
  const lines = Array.from({ length: COUNT }, (_, i) => ({ station: 0, turn: i / COUNT }));
  for (const lambda of [0, 1]) {
    const k: number = lambda === 0 ? least / Math.sqrt(2 - least * least) : 1;
    const norm: number = Math.sqrt(1 + k * k * (1 + lambda * lambda));
    const at = (v: number): ILoftPlace => {
      const s: number = lambda * v * (1 - v * v);
      return { ...placeOf(s, v / GIRTH), at: [0, s, v] };
    };
    const [change] = turnLoftRim({
      rim: { closed: true, ways: Array.from({ length: COUNT + 1 }, (_, i) => i * GIRTH / COUNT) },
      lines, slide: SLIDE, near: 1, stretch: 1, precision: least / 2,
      at: (way) => ({
        low: at(-way), high: at(-way - 0.5), share: 0, across: [-k / norm, k * lambda * GIRTH / norm],
      }),
    });
    const readings: ILoftRimOffset[] = [];
    const [u, share] = change!([-1, 0], (item) => readings.push(item));
    const v: number = share * GIRTH;
    const reading: ILoftRimOffset = readings[0]!;
    assert.ok(Math.abs(reading.size - Math.sqrt(u * u + v * v)) < 1e-12);
    assert.ok(Math.abs(reading.chordArea - u) < 1e-12);
    const slope: number = 0.75 * lambda;
    const area: number = (u - slope * v) / Math.sqrt(1 + slope * slope);
    assert.ok(reading.localArea !== null && Math.abs(reading.localArea - area) < 1e-12);
    // The analytical witness is independent of the transfer used above.
    const a: number = -k / norm;
    const b: number = k * lambda / norm;
    assert.ok(Math.abs(1 - 2 * a * a / Math.max(least * least, a * a + b * b)) < 1e-12);
  }
});

test("neighbours on either side of a crossing agree on its place after a bend", () => {
  const rim = { closed: false, ways: [0, 1, 2] };
  const lines = [0, 1, 2].map((i) => ({ station: 0, turn: i / GIRTH }));
  const found = stretchLoftRim({
    rim, far: 4,
    lines: lines.map(({ turn }) => ({ along: 0, turn, cell: 0, met: null })),
    leave: (_, turn) => {
      const round = turn * GIRTH;
      const place = placeOf(round * round, turn);
      return { at: [0, place.station, round], places: [place, place] };
    },
  });
  assert.ok(found);
  const changes = turnLoftRim({
    rim, lines, near: 1, stretch: found.stretch, slide: SLIDE,
    at: (way) => {
      const { low, high, share } = found.at(way);
      return { low: low.places[0], high: high.places[0], share };
    },
  });
  const middle = found.places[1]!.places[0];
  for (const [i, change] of changes.entries()) {
    const [along, around] = change([0, (1 - i) / GIRTH]);
    assert.ok(isNear([along, lines[i]!.turn + around], [middle.station, middle.turn]));
  }
});
