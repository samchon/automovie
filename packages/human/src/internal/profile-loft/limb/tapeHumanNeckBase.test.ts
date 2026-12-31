import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { findHumanNeckSide } from "./findHumanNeckSide";
import { tapeHumanNeckBase } from "./tapeHumanNeckBase";

const RADIUS: number = 50;
const SIDE: number = 1400;
const BETWEEN = { low: SIDE - 200, high: SIDE + 200 } as const;

/** An upright round neck whose places are heights. Under `shoulder` it is three times as wide, and a hollow lies between the directions 30 and 150. */
function neck(
  { shoulder = -Infinity, hollow = false }: { shoulder?: number; hollow?: boolean } = {},
): (place: number, direction: number) => AutoMovieVector3Tuple {
  return (place, direction) => {
    const turn: number = direction * Math.PI / 180;
    const [x, z]: [number, number] = [RADIUS * AutoMovieGeometryMath.cos(turn), RADIUS * AutoMovieGeometryMath.sin(turn)];
    return [(place < shoulder ? 3 : 1) * x, place, hollow && direction > 30 && direction < 150 ? RADIUS / 4 : z];
  };
}

/** Chords of three degrees fall short of a circle's arc by this share, and of an ellipse's by no more than twice as much. */
const CHORD: number = 2 * (1 - AutoMovieGeometryMath.sin(Math.PI / 120) / (Math.PI / 120));

function lengthOf(...args: Parameters<typeof tapeHumanNeckBase>): number {
  const { girth, missing } = tapeHumanNeckBase(...args);
  assert.ok(girth !== null, `No crossing at ${missing}`);
  return girth;
}

function near(drawn: number, expected: number): void {
  assert.ok(drawn <= expected + 1e-2 && drawn >= expected * (1 - CHORD) - 1e-2, `${drawn} for ${expected}`);
}

describe("tapeHumanNeckBase", (): void => {
  test("a level tape crosses the skin at a narrow neck between height samples", (): void => {
    const u: number = 8.5 / 16;
    const at = (place: number, direction: number): AutoMovieVector3Tuple => {
      const turn: number = direction * Math.PI / 180;
      const front: number = Math.max(0, Math.sin(turn));
      const offset: number = (place - u) / 0.06;
      const radius: number = RADIUS - 3 * Math.exp(-offset * offset) * front * front;
      return [radius * Math.cos(turn), 100 * place, radius * Math.sin(turn)];
    };
    // Every point of this strictly convex level section lies at place u.
    // Sum its three-degree chords independently of the plane solver.
    let expected: number = 0;
    for (let turn: number = 0; turn < 360; turn += 3) {
      const [x, , z] = at(u, turn);
      const [a, , b] = at(u, turn + 3);
      expected += Math.hypot(x - a, z - b);
    }
    const actual: number = lengthOf(at, { cervicale: u, sideNeck: 100 * u, low: 0, high: 1 });
    assert.ok(Math.abs(actual - expected) < 0.01, `${actual} vs ${expected} mm`);
  });

  test("the side finder keeps the accepted height sample and never traces a zero refinement twice", () => {
    const counts = [2, 4].map((n) => {
      let reads = 0;
      for (let i = 0; i < n; ++i) {
        const at = neck();
        const range = { ...BETWEEN, sideNeck: SIDE + i };
        const side = findHumanNeckSide.locate((place, turn) => {
          ++reads;
          return at(place, turn);
        }, range, i % 2 === 1);
        assert.ok(side);
        assert.ok(Math.abs(side.point[0] - RADIUS) < 1e-9 && Math.abs(side.point[2]) < 1e-9);
        assert.equal(side.turn, 0);
        assert.equal(side.place, range.sideNeck);
      }
      return reads;
    });
    // On a cylinder the 59 interior bearings each need the two ends and one exact linear crossing.
    assert.ok(counts.every((reads, i) => reads <= (2 << i) * 59 * 3), String(counts));
  });

  test("side samples on either limit keep their own point and a missing neighbour blocks refinement", () => {
    for (const sideNeck of [BETWEEN.low, BETWEEN.high]) {
      let reads = 0;
      const at = neck();
      const end = findHumanNeckSide.locate((place, turn) => {
        ++reads;
        return at(place, turn);
      }, { ...BETWEEN, sideNeck });
      assert.deepEqual(end, { turn: 0, place: sideNeck, point: at(sideNeck, 0) });
      assert.equal(reads, 2 * 59);
    }
    const missed = findHumanNeckSide.locate((place, turn) => {
      const off = turn - 1;
      return [50 - off * off, turn === 3 ? SIDE + 1 : place, turn];
    }, { ...BETWEEN, sideNeck: SIDE });
    assert.deepEqual(missed, { point: [49, SIDE, 0], place: SIDE, turn: 0 });
  });

  test("the base rests across the flat while the upright tape starts on the outermost point", () => {
    const at = (place: number, turn: number): AutoMovieVector3Tuple =>
      [50 - Math.abs(turn) / (turn < 0 ? 12 : 24), place - turn / 4, turn];
    const places = { cervicale: SIDE, sideNeck: SIDE, ...BETWEEN };
    const side = findHumanNeckSide.locate(at, places)!;
    assert.equal(side.turn, 0);
    assert.deepEqual(side.point, at(side.place, side.turn));
    assert.ok(Math.abs(side.point[1] - SIDE) < 1e-3);
    // At 49.5 mm the two edges are 6 mm behind and 12 mm ahead.
    const { middle } = tapeHumanNeckBase(at, places);
    assert.ok(Math.abs(middle[2] - 3) < 1e-3);
  });

  test("goes level round a neck whose points lie at one height", (): void => {
    near(lengthOf(neck(), { cervicale: SIDE, sideNeck: SIDE, ...BETWEEN }), 2 * Math.PI * RADIUS);
  });

  test("follows the plane of the back and side points on to the front", (): void => {
    // A plane that falls by sqrt(3) radii over one radius cuts the round neck in an ellipse twice as long
    // as it is wide, whose whole way round is 9.688448220547675 radii.
    const cervicale: number = SIDE + Math.sqrt(3) * RADIUS;
    near(lengthOf(neck(), { cervicale, sideNeck: SIDE, ...BETWEEN }), 9.688448220547675 * RADIUS);
  });

  test("takes the side points at their height on sections that lean", (): void => {
    // The same skin, whose sections fall by a quarter of their way to the front, has the same tape.
    const upright = neck();
    const lean = (place: number, direction: number): AutoMovieVector3Tuple => {
      const [x, , z]: AutoMovieVector3Tuple = upright(place, direction);
      return [x, place - z / 4, z];
    };
    const drawn: number = lengthOf(lean, { cervicale: SIDE - RADIUS / 4, sideNeck: SIDE, ...BETWEEN });
    near(drawn, 2 * Math.PI * RADIUS);
  });

  test("spans a hollow of the skin", (): void => {
    // Over the hollow the tape runs straight, so a third of the circle gives way to its chord.
    const drawn: number = lengthOf(neck({ hollow: true }), { cervicale: SIDE, sideNeck: SIDE, ...BETWEEN });
    near(drawn, (4 * Math.PI / 3 + Math.sqrt(3)) * RADIUS);
  });

  test("leaves out the shoulders beside the neck", (): void => {
    // The plane falls towards the front, so it runs through the shoulders ahead of the side points.
    const places = { cervicale: SIDE + 20, sideNeck: SIDE, ...BETWEEN };
    const drawn: number = lengthOf(neck({ shoulder: SIDE - 1 }), places);
    // At most the front corners of the neck's own breadth are added to the tape without shoulders.
    const bare: number = lengthOf(neck(), places);
    assert.ok(drawn <= bare + 2 * (2 - Math.PI / 2) * RADIUS * Math.sqrt(1 + (20 / RADIUS) * (20 / RADIUS)), `${drawn} for ${bare}`);
  });

  test("the last chord crosses the side of the tape continuously", () => {
    const places = { cervicale: SIDE + 20, sideNeck: SIDE, ...BETWEEN };
    const at = neck();
    const read = (width: number) => lengthOf((place, turn) => {
      const [x, y, z] = at(place, turn);
      // At the level side section the two landmarks stay where they
      // were. A point of the shoulder crosses the oblique tape.
      return [turn === 60 && y < SIDE - 1 ? width : x, y, z];
    }, places);
    assert.ok(Math.abs(read(RADIUS - 1e-5) - read(RADIUS + 1e-5)) < 1e-3);
  });
});


test("one missing direction leaves the tape open while a shoulder outside the side points does not", (): void => {
  const at = neck();
  const places = { cervicale: SIDE, sideNeck: SIDE, ...BETWEEN };
  const broken = tapeHumanNeckBase((place, turn) => at(turn === 30 ? SIDE + 1 : place, turn), places);
  assert.equal(broken.girth, null);
  assert.equal(broken.missing, 30);
  near(lengthOf(at, places), 2 * Math.PI * RADIUS);
});

test("warm-starts each ray from the previous crossing and falls back on a discontinuous jump", (): void => {
  const measure = (at: (place: number, direction: number) => AutoMovieVector3Tuple, cervicale: number) => {
    let reads: number = 0;
    const result = tapeHumanNeckBase((place, turn) => {
      ++reads;
      return at(place, turn);
    }, { cervicale, sideNeck: SIDE, ...BETWEEN });
    return { ...result, reads };
  };
  const level = measure(neck(), SIDE);
  near(level.girth!, 2 * Math.PI * RADIUS);
  // On a level neck every extrapolated ray in tapeHumanNeckBase accepts on the first sample.
  assert.ok(level.reads <= 310, `level reads=${level.reads}`);
  // Positive control: an inclined neck with a non-linear warp breaks the linear guess and requires bracketed solves.
  const base = neck();
  const warped = measure((place, turn) => {
    const [x, y, z] = base(place, turn);
    const wave = 40 * AutoMovieGeometryMath.sin(turn * Math.PI / 6);
    return [x, y + wave, z];
  }, SIDE + 30);
  assert.ok(warped.girth !== null);
  assert.ok(warped.reads >= level.reads + 200, `warped reads=${warped.reads} vs level=${level.reads}`);
});
