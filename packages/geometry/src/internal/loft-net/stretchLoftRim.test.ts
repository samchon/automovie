import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import type { ILoftPlace } from "./ILoftPlace";
import { stretchLoftRim } from "./stretchLoftRim";

const { cos, sin } = AutoMovieGeometryMath;

/** Crossings on the rim, and the longest way between two lines that are looked at. */
const COUNT: number = 24;
const FAR: number = 0.25;

/** A place on a line along a tube with a radius of one. */
const placeOf = (turn: number, station: number): ILoftPlace => {
  const angle: number = 2 * Math.PI * turn;
  const [x, z]: [number, number] = [cos(angle), sin(angle)];
  return { at: [x, station, z], normal: [x, 0, z], distance: 0, rise: 0, cell: 0, station, turn, vertices: [0, 0, 0], shares: [1, 0, 0] };
};

/** Carry the crossings of a level rim to one that comes out at a height over each turn. */
function stretch(heightOf: (turn: number) => number, closed: boolean = true) {
  const step: number = 2 * sin(Math.PI / COUNT);
  return stretchLoftRim({
    rim: { closed, ways: Array.from({ length: COUNT + (closed ? 1 : 0) }, (_, i) => i * step) },
    lines: Array.from({ length: COUNT }, (_, i) => ({ along: 0, turn: i / COUNT, cell: 0, met: null })),
    leave: (_, turn) => {
      const place: ILoftPlace = placeOf(turn, heightOf(turn - Math.floor(turn)));
      return { at: place.at, places: [place, place] };
    },
    far: FAR,
  })!.places;
}

/** Ways between places that follow each other. */
const gapsOf = (found: ReturnType<typeof stretch>): readonly number[] => found.slice(1).map(({ at: [x, y, z] }, i) => {
  const [a, b, c] = found[i]!.at;
  return Math.sqrt((a - x) * (a - x) + (b - y) * (b - y) + (c - z) * (c - z));
});

test("a closed rim with missing bearings needs a continuous path on the intersection", () => {
  const quarters = [0, 0.25, 0.5, 0.75];
  const at = (turn: number) => {
    const place = placeOf(turn, 0);
    return { at: place.at, places: [place, place] as const };
  };
  const input = {
    rim: { closed: true, ways: [...quarters, 1] },
    lines: quarters.map((turn) => ({ along: 0, turn, cell: 0, met: at(turn) })),
    leave: () => null,
    far: FAR,
  };
  assert.equal(stretchLoftRim(input), null);
  assert.equal(stretchLoftRim({ ...input, between: (from) => from }), null);
  const found = stretchLoftRim({
    ...input,
    between: (from, to, _, share) => {
      const turn = from.places[0].turn;
      const span = to.places[0].turn - turn;
      return at(turn + share * (span - Math.round(span)));
    },
  });
  assert.ok(found);
  assert.equal(found.places.length, 4);
  assert.ok(Math.abs(found.stretch - 2 * Math.PI) < 0.02);
});

test("a rim that only moves along the part keeps every crossing on its line", (): void => {
  for (const [i, { places: [{ turn, station }] }] of stretch(() => 3).entries()) {
    assert.ok(Math.abs(turn - i / COUNT) < 1e-9);
    assert.equal(station, 3);
  }
});

test("a rim that becomes a long narrow loop keeps its crossings evenly apart", (): void => {
  // It goes down by twelve radii to a point opposite its start.
  const found = stretch((turn) => {
    const part = 1 - 2 * Math.abs(turn - 0.5);
    return -12 * (part * part * part);
  });
  const gaps: readonly number[] = gapsOf(found);
  const mean: number = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
  // The chords cut the bends of the loop.
  for (const gap of gaps) assert.ok(gap > 0.7 * mean && gap < 1.3 * mean, `${gap} beside a mean of ${mean}`);
  const turns: readonly number[] = found.map(({ places: [{ turn }] }) => turn);
  assert.ok(turns.slice(1).every((turn, i) => turn > turns[i]!));
  // Neither way round on average.
  assert.ok(Math.abs(turns.reduce((sum, turn, i) => sum + turn - i / COUNT, 0)) < 1e-6 * COUNT);
});

test("the ends of an open rim stay on their lines", (): void => {
  const found = stretch((turn) => 8 * turn * turn, false);
  assert.equal(found[0]!.places[0].turn, 0);
  assert.equal(found.at(-1)!.places[0].turn, (COUNT - 1) / COUNT);
  // The rim is steeper towards its end, so the crossings go there.
  assert.ok(found[COUNT / 2]!.places[0].turn > 0.5 + 1 / COUNT);
});

test("subdivision carries both material shares in line order", () => {
  const visited: number[] = [];
  const rim = stretchLoftRim({
    rim: { closed: false, ways: [0, 1] },
    lines: [0, 1].map((i) => ({ along: 0, turn: i / 4, cell: 0, met: null, holds: [i, 1 - i] as const })),
    leave: (_, turn, __, holds) => {
      visited.push(turn);
      assert.deepEqual(holds, [turn * 4, 1 - turn * 4]);
      const place = placeOf(turn, 0);
      return { at: place.at, places: [place, place] };
    },
    far: 1,
  });
  assert.ok(rim);
  assert.deepEqual(visited, [0, 0.25, 0.125]);
});

test("a rim is unknown where a line does not come out", (): void => {
  assert.equal(stretchLoftRim({
    rim: { closed: true, ways: [0, 1, 2] }, lines: [0, 0.5].map((turn) => ({ along: 0, turn, cell: 0, met: null })), leave: () => null, far: FAR,
  }), null);
});

test("both skins follow the measured crossing between unequal chords", () => {
  let calls = 0;
  const rim = stretchLoftRim({
    rim: { closed: false, ways: [0, 1, 2] },
    lines: [0, 1, 2].map((i) => ({ along: 0, turn: i / 8, cell: 0, met: null })),
    leave: (_, turn) => {
      ++calls;
      const first = placeOf(turn, 64 * turn * turn);
      const other = placeOf(1 - turn, -first.station);
      return { at: first.at, places: [first, other] };
    },
    far: 4,
  });
  assert.ok(rim);
  // The middle line moves inside the second chord. Its meeting is on the
  // parabola, below the chord. Both charts must pass through it continuously.
  const middle = rim.places[1]!;
  assert.ok(middle.places[0].turn > 1 / 8 && middle.places[0].turn < 1 / 4);
  for (const delta of [-1e-8, 0, 1e-8]) {
    const { low, high, share } = rim.at(1 + delta);
    for (const side of [0, 1] as const) {
      const station = low.places[side].station * (1 - share) + high.places[side].station * share;
      assert.ok(Math.abs(station - middle.places[side].station) <= 8 * Math.abs(delta));
    }
  }
  // Three measured lines and one relocated crossing. Reading either side is interpolation only.
  assert.equal(calls, 4);
});

test("an isolated crossing at an open end has no second interval", () => {
  const place = placeOf(0.25, 3);
  const rim = stretchLoftRim({
    rim: { closed: false, ways: [0] },
    lines: [{ along: 0, turn: 0.25, cell: 0, met: null }],
    leave: () => ({ at: place.at, places: [place, place] }),
    far: FAR,
  });
  assert.ok(rim);
  for (const way of [-1, 0, 1])
    assert.deepEqual(rim.at(way), { low: rim.places[0], high: rim.places[0], share: 0 });
});

test("a rim is unknown when an interval jumps to another sheet or breaks at a midpoint", () => {
  const count = 8;
  const step = 2 * sin(Math.PI / count);
  const ways = Array.from({ length: count }, (_, i) => i * step);
  const lines = Array.from({ length: count }, (_, i) => ({ along: 0, turn: i / count, cell: 0, met: null }));

  // Step discontinuity at the last segment: halving 6 times never shrinks the 20-unit jump.
  const jumped = stretchLoftRim({
    rim: { closed: false, ways },
    lines,
    leave: (_, turn) => {
      const place = placeOf(turn, turn >= (count - 1.5) / count ? -20 : 0);
      return { at: place.at, places: [place, place] };
    },
    far: FAR,
  });
  assert.equal(jumped, null);

  // Missing midpoint on a stretched segment breaks the rim instead of skipping across the hole.
  const brokenMidpoint = stretchLoftRim({
    rim: { closed: false, ways: [0, 1] },
    lines: [0, 1].map((i) => ({ along: 0, turn: i / 4, cell: 0, met: null })),
    leave: (_, turn) => {
      if (turn > 0.05 && turn < 0.2) return null;
      const place = placeOf(turn, turn * 8);
      return { at: place.at, places: [place, place] };
    },
    far: FAR,
  });
  assert.equal(brokenMidpoint, null);

  // An open rim that folds back in turn by more than `far` in both directions is multi-valued in turn.
  const foldedOpen = stretchLoftRim({
    rim: { closed: false, ways: [0, 1, 2, 3] },
    lines: [
      { along: 0, turn: 0.1, cell: 0, met: { at: placeOf(0.1, 0).at, places: [placeOf(0.1, 0), placeOf(0.1, 0)] } },
      { along: 0, turn: 0.08, cell: 0, met: { at: placeOf(0.08, -2).at, places: [placeOf(0.08, -2), placeOf(0.08, -2)] } },
      { along: 0, turn: 0.1, cell: 0, met: { at: placeOf(0.1, -4).at, places: [placeOf(0.1, -4), placeOf(0.1, -4)] } },
      { along: 0, turn: 0.08, cell: 0, met: { at: placeOf(0.08, -6).at, places: [placeOf(0.08, -6), placeOf(0.08, -6)] } },
    ],
    leave: (_, turn) => {
      const place = placeOf(turn, 0);
      return { at: place.at, places: [place, place] };
    },
    far: FAR,
  });
  assert.equal(foldedOpen, null);

  // Positive control: a genuinely steep continuous slope shrinks under halving and stays valid.
  const steepContinuous = stretchLoftRim({
    rim: { closed: false, ways },
    lines,
    leave: (_, turn) => {
      const place = placeOf(turn, 40 * turn);
      return { at: place.at, places: [place, place] };
    },
    far: FAR,
  });
  assert.ok(steepContinuous);
  assert.equal(steepContinuous.places.length, count);
});
