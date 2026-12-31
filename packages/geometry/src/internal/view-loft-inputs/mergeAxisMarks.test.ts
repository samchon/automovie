import type {
  IAutoMovieConstructionAxis,
  IAutoMovieConstructionLoft,
  IAutoMovieConstructionOutline,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ISectionForm } from "../section-form/ISectionForm";
import { meshSections } from "../section-form/meshSections";
import { prepareLoftForm } from "../section-form/prepareLoftForm";
import type { ISweepPlace } from "../sweep-form/ISweepPlace";
import type { ISweepRow } from "../sweep-form/ISweepRow";
import { divideSweepRows } from "../sweep-form/divideSweepRows";
import { requireGeometryValue } from "../test/engine/geometry/requireGeometryValue";
import { add, dot, length, scale, subtract } from "../vectors/vector3";
import { mergeAxisMarks } from "./mergeAxisMarks";

const DEVIATION: number = 1e-4;

/** A square post with sections of the given half widths, or of 5 cm at each end of its axis. */
function post(
  axis: IAutoMovieConstructionAxis,
  end: number,
  sizes: readonly (readonly [station: number, half: number])[] = [[0, 1 / 20], [end, 1 / 20]],
): ISectionForm {
  const square = (half: number): IAutoMovieConstructionLoft.IKnot[] =>
    ([[1, 1], [-1, 1], [-1, -1], [1, -1]] as const).map(([x, y]) => ({ point: [x * half, y * half], corner: true }));
  return requireGeometryValue(prepareLoftForm({
    type: "loft",
    name: "post",
    axis,
    loops: [{ name: "skin", sections: sizes.map(([station, half]) => ({ station, outline: square(half) })) }],
  }, DEVIATION));
}

/** Powers of the polynomial with these five roots, from the constant up. */
function powers(roots: readonly number[]): number[] {
  return roots.reduce<number[]>(
    (row, root) => [...row, 0].map((_, k: number) => (row[k - 1] ?? 0) - root * (row[k] ?? 0)),
    [1],
  );
}

/** One span from station 0 to `end` that holds a quintic with these powers of its normalized parameter. */
function quintic(
  row: readonly number[],
  end: number,
  parameter?: IAutoMovieConstructionOutline["parameter"],
): IAutoMovieConstructionOutline {
  const at = (share: number, order: 0 | 1 | 2): number =>
    row.reduce((sum, term, k) => sum + (k < order ? 0 : term * [1, k, k * (k - 1)][order]! * share ** (k - order)), 0);
  return {
    knots: [0, 1].map((share: number) => ({
      site: `share.${share}`, station: share * end, value: at(share, 0), jet: { first: at(share, 1), second: at(share, 2) },
    })),
    ...(parameter && { parameter }),
  };
}

/** Farthest that a line along the walls lies from the chords of its rows, in metres. */
function farthestLine(form: ISectionForm): number {
  let most: number = 0;
  for (const wall of form.walls) {
    const place = (at: number): ISweepPlace => {
      const frame = form.frame(at);
      return {
        frame,
        loops: [wall.outline(at)],
        lift: ({ x, y }) => add(frame.origin, add(scale(frame.x, x), scale(frame.y, y))),
      };
    };
    const rows: ISweepRow[] = divideSweepRows({ round: form.round, marks: wall.marks, place }, DEVIATION);
    for (const [i, end] of rows.slice(1).entries()) {
      const start: ISweepRow = rows[i]!;
      for (let k: number = 1; k < 32; ++k) {
        const { loops: [outline], lift } = place(start.at + ((end.at - start.at) * k) / 32);
        for (const [j, point] of outline!.entries()) {
          const [a, b] = [start.loops[0]![j]!, end.loops[0]![j]!];
          const [chord, way] = [subtract(b, a), subtract(lift(point), a)];
          const share: number = Math.max(0, Math.min(1, dot(way, chord) / dot(chord, chord)));
          most = Math.max(most, length(subtract(way, scale(chord, share))));
        }
      }
    }
  }
  return most;
}

/** The same form with its walls marked at the given stations alone. */
function markedAt(form: ISectionForm, marks: readonly number[]): ISectionForm {
  return { ...form, walls: form.walls.map((wall) => ({ ...wall, marks: [...marks] })) };
}

/** Farthest that the drawn centre line of a level post lies from its axis along x, in metres. */
function farthest(form: ISectionForm): number {
  const { positions } = requireGeometryValue(meshSections(form, DEVIATION));
  const rows: Map<number, number[]> = new Map();
  for (let i: number = 0; i < positions.length; i += 3) {
    const row: number[] = rows.get(positions[i + 1]!) ?? [];
    row.push(positions[i]!);
    rows.set(positions[i + 1]!, row);
  }
  const centres: [height: number, x: number][] = [...rows]
    .map(([height, xs]): [number, number] => [height, (Math.min(...xs) + Math.max(...xs)) / 2])
    .sort(([a], [b]) => a - b);
  let most: number = 0;
  for (const [i, [high, there]] of centres.entries()) {
    if (i === 0) continue;
    const [low, here] = centres[i - 1]!;
    for (let k: number = 0; k <= 16; ++k) {
      const drawnAt: number = here + ((there - here) * k) / 16;
      const axisAt: number = form.frame(low + ((high - low) * k) / 16).origin.x;
      most = Math.max(most, Math.abs(drawnAt - axisAt));
    }
  }
  return most;
}

describe("mergeAxisMarks", () => {
  test("adds the marks inside a wall in metres and keeps its own stations", () => {
    const stations: number[] = [0, 0.4, 0.6];
    // Below, at both ends, inside, one rounding step on either side of 400 mm, and beyond.
    const marks: number[] = [-5, 0, 100, 250, 400 - 1e-13, 400 + 1e-13, 500, 600, 900];
    const asked: number[][] = [];
    const axis = {
      marks: (...range: number[]): number[] => {
        asked.push(range);
        return marks;
      },
    };
    assert.deepEqual(mergeAxisMarks(axis, stations, 0.0005), [0, 0.1, 0.25, 0.4, 0.5, 0.6]);
    assert.deepEqual(asked, [[0, 600, 0.5]]);
    assert.deepEqual(mergeAxisMarks({}, stations, 0.0005), stations);
  });

  test("draws an origin whose three coordinates all bend and which meets its chord at every probe", () => {
    // Along (1, 1, 1) each coordinate runs ahead by 4 t^2 (1 - t)^2, which stays on the chord. Across
    // it, x and z part by 1.4 p for p = t(t - 1/4)(t - 1/2)(t - 3/4)(t - 1), which no probe sees.
    const across = (side: number): IAutoMovieConstructionOutline => quintic(
      [0, 1 + (3 / 32) * side, 4 - (25 / 32) * side, -8 + (35 / 16) * side, 4 - (5 / 2) * side, side], 1,
    );
    const form: ISectionForm = post({
      type: "parallel",
      origin: { x: across(1.4), y: across(0), z: across(-1.4) },
      u: { x: 1, y: 0, z: 0 },
      v: { x: 0, y: 0, z: 1 },
    }, 1);
    const places = Array.from({ length: 257 }, (_, k: number) => form.frame(k / 256).origin);
    // Every coordinate only rises, so no turning point marks the bend.
    for (const key of ["x", "y", "z"] as const)
      assert.ok(places.every((place, k: number) => k === 0 || place[key] > places[k - 1]![key]));
    assert.ok(farthestLine(form) <= 2 * DEVIATION, `${farthestLine(form)} m off the walls`);
    const missed: number = 1.4 * Math.SQRT2 * (1 / 16) * (3 / 16) * (7 / 16) * (11 / 16) * (15 / 16);
    assert.ok(farthestLine(markedAt(form, [0, 1])) >= missed - 1e-12);
  });

  test("draws an origin over an angle that meets its chord at both quarters and the middle", () => {
    // With t the share of the half turn, the quarters of the station lie at 1/3 and 2/3. There and
    // at the middle and the ends, 1/2 + 25/16 v - 9/4 v^3 for v = t - 1/2 is the station's share.
    const bend: readonly number[] = powers([0, 1 / 3, 1 / 2, 2 / 3, 1]);
    const even: readonly number[] = [0, -1 / 8, 27 / 8, -9 / 4, 0, 0];
    const drift: IAutoMovieConstructionOutline = quintic(
      even.map((term: number, k: number) => 0.1 * (term + 20 * bend[k]!)), 0.8, { type: "angle", bottom: 0, top: 0.8 },
    );
    const axis: IAutoMovieConstructionAxis = { type: "level", origin: { x: drift, z: quintic([0, 0, 0, 0, 0, 0], 0.8) } };
    const form: ISectionForm = post(axis, 0.8);
    assert.ok(farthestLine(form) <= 2 * DEVIATION, `${farthestLine(form)} m off the walls`);
    // Drawn from its ends alone it misses by about 9 mm at a tenth of the half turn.
    assert.ok(farthestLine(markedAt(form, [0, 0.8])) >= 0.005);
    const swelling: ISectionForm = post(axis, 0.8, [[0, 0.05], [0.3, 0.12], [0.8, 0.04]]);
    assert.ok(farthestLine(swelling) <= 2 * DEVIATION, `${farthestLine(swelling)} m off the walls`);
  });

  test("draws an origin over a root beside sections that change", () => {
    // With t the root of the station's share, its quarters lie at 1/2, sqrt(1/2) and sqrt(3/4).
    const bend: readonly number[] = powers([0, 1 / 2, Math.SQRT1_2, Math.sqrt(3 / 4), 1]);
    const drift: IAutoMovieConstructionOutline = quintic(
      bend.map((term: number, k: number) => 0.1 * ((k === 2 ? 1 : 0) + 4 * term)), 0.8, { type: "root", end: "bottom", pole: 0 },
    );
    const axis: IAutoMovieConstructionAxis = { type: "level", origin: { x: drift, z: quintic([0, 0, 0, 0, 0, 0], 0.8) } };
    assert.ok(farthestLine(markedAt(post(axis, 0.8), [0, 0.8])) >= 0.005);
    for (const form of [post(axis, 0.8), post(axis, 0.8, [[0, 0.05], [0.3, 0.12], [0.8, 0.04]])])
      assert.ok(farthestLine(form) <= 2 * DEVIATION, `${farthestLine(form)} m off the walls`);
  });

  test("draws the bends of a loft whose every quarter lies on the chord", () => {
    // The origin sways by 10 mm between two sections and crosses its chord at every 200 mm.
    const sway: IAutoMovieConstructionOutline = {
      knots: [0, 1, 0, -1, 0, 1, 0, -1, 0].map((side: number, i: number) => ({
        site: `sway.${i}`, station: i / 10, value: side / 100,
      })),
    };
    const upright: IAutoMovieConstructionOutline = {
      knots: [{ site: "low", station: 0, value: 0 }, { site: "high", station: 0.8, value: 0 }],
    };
    const form: ISectionForm = post({ type: "level", origin: { x: sway, z: upright } }, 0.8);
    // A wall is halved by its middle and quarters, between which a cubic may bow a little farther.
    assert.ok(farthest(form) <= 2 * DEVIATION, `${farthest(form)} m off the axis`);
    // The same form without the marks of its axis is drawn straight through every bend.
    assert.ok(farthest(markedAt(form, [0, 0.8])) >= 0.01 - 1e-12);
  });

  test("draws a drift that only rises and yet meets its chord at both quarters and the middle", () => {
    // With t the share of 0.8 m, x is 0.1 (t + 30 p) for p = t(t - 1/4)(t - 1/2)(t - 3/4)(t - 1).
    // At both ends p' is 3/32 and p'' is -25/16 and 25/16. The least p' is -29/1024, so x only
    // rises, and its two knots are the only places where the outline itself turns or ends.
    const slope: number = 0.1 * (1 + (30 * 3) / 32);
    const bend: number = (0.1 * 30 * 25) / 16;
    const drift: IAutoMovieConstructionOutline = {
      knots: [
        { site: "low", station: 0, value: 0, jet: { first: slope, second: -bend } },
        { site: "high", station: 0.8, value: 0.1, jet: { first: slope, second: bend } },
      ],
    };
    const upright: IAutoMovieConstructionOutline = {
      knots: [{ site: "low", station: 0, value: 0 }, { site: "high", station: 0.8, value: 0 }],
    };
    const form: ISectionForm = post({ type: "level", origin: { x: drift, z: upright } }, 0.8);
    const xs: number[] = Array.from({ length: 65 }, (_, k: number) => form.frame((0.8 * k) / 64).origin.x);
    assert.ok(xs.every((x: number, k: number) => k === 0 || x > xs[k - 1]!));
    for (const k of [16, 32, 48]) assert.ok(Math.abs(xs[k]! - (0.1 * k) / 64) <= 1e-12);

    assert.ok(farthest(form) <= 2 * DEVIATION, `${farthest(form)} m off the axis`);
    // From its two ends alone the wall is drawn straight, and misses by 3 |p| at t = 1/16.
    const missed: number = (3 * (1 / 16) * (3 / 16) * (7 / 16) * (11 / 16) * (15 / 16));
    assert.ok(Math.abs(farthest(markedAt(form, [0, 0.8])) - missed) <= 1e-12);
  });

  test("gives a loft a section plane at both ends of a turn between its two sections", () => {
    const { walls, frame } = post({
      type: "jointed",
      centres: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0.3, z: 0 }, { x: 0.3, y: 0.3, z: 0 }],
      halves: [0.05],
      up: { x: 0, y: 0, z: 1 },
    }, 0.4);
    const marks: readonly number[] = walls[0]!.marks;
    assert.equal(marks.length, 4);
    const [first, start, end, last] = marks as [number, number, number, number];
    assert.deepEqual([first, last], [0, 0.4]);
    // The turn takes twice its half length, and its planes there are square to the two segments.
    assert.ok(Math.abs(end - start - 0.1) <= 1e-12);
    assert.ok(Math.abs(Math.abs(frame(start).normal.y) - 1) <= 1e-12);
    assert.ok(Math.abs(Math.abs(frame(end).normal.x) - 1) <= 1e-12);
  });
});
