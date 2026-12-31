import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieTolerance,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { cubicFrom } from "../internal/motion-measuring/cubicFrom";
import { EXCAVATOR_RIG } from "../internal/test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../internal/test/FOUR_LEGGED_RIG";
import { TWO_LEGGED_RIG } from "../internal/test/TWO_LEGGED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { evaluateStagedCurve } from "../internal/test/evaluateStagedCurve";
import { raiseBoom } from "../internal/test/raiseBoom";
import { refuseStaged } from "../internal/test/refuseStaged";
import { stageBases } from "../internal/test/stageBases";
import { AutoMovieKinematicsBaseLaying } from "./AutoMovieKinematicsBaseLaying";
import type { AutoMovieKinematicsMotionDemand } from "./AutoMovieKinematicsMotionDemand";
import { AutoMovieKinematicsMotionFolding } from "./AutoMovieKinematicsMotionFolding";

describe("A movement with the fewest numbers", (): void => {
  const tolerance: IAutoMovieTolerance = { distance: 1e-6, angle: 1e-6, time: 1e-6 };
  const curve = (times: readonly number[], rows: readonly (readonly number[])[]): IAutoMovieStagedCurve =>
    ({ kind: "scalar", width: 1, times: Float64Array.from(times), coefficients: Float64Array.from(rows.flat()) });

  test("the demands of four bodies are read once across eight pieces", (): void => {
    const pieces = Array.from({ length: 8 }, (_, body) => ({
      body, holder: -1, interval: { start: 0, end: 1 }, place: null, attitude: null,
      coordinates: [curve([0, 1], [[body, 1, 0, 0]])], still: new Float64Array(1),
    }));
    let visited = 0;
    const demand: AutoMovieKinematicsMotionDemand.IDemand = {
      statements: new Int32Array(), unread: new Int32Array(),
      unknowns: [0, 2, 4, 6].map((body) => ({
        from: 0, to: 1, unknown: {
          get body() {
            ++visited;
            return body;
          },
          root: false, coordinates: Int32Array.of(0),
        },
      })),
    };
    const folded = acceptStaged(AutoMovieKinematicsMotionFolding.fold({ pieces, corrections: [], demand, tolerance }));
    assert.equal(visited, 4);
    for (const [i, piece] of folded.entries()) {
      if (i % 2 === 0) assert.equal(piece, pieces[i]);
      else assert.deepEqual(piece.coordinates, [null]);
    }
  });

  test("a correction is added and every value is the sum", (): void => {
    const { pieces } = raiseBoom(60);
    const body = pieces[1];
    assert.ok(body);
    const bump = curve([2, 3, 4], [[0, 0, -30, 20], [-10, 0, 30, -20]]);
    const correction: IAutoMovieResolvedPieces = {
      ...body, interval: { start: 2, end: 4 }, place: null, attitude: null, still: new Float64Array(body.still.length),
      coordinates: body.coordinates.map((_, number) => (number === 1 ? bump : null)),
    };
    const folded = acceptStaged(AutoMovieKinematicsMotionFolding.fold({ pieces, corrections: [correction], demand: null, tolerance }));
    const unchanged = acceptStaged(AutoMovieKinematicsMotionFolding.fold({ pieces, corrections: [], demand: null, tolerance }));
    const replay = acceptStaged(AutoMovieKinematicsMotionFolding.fold({ pieces, corrections: [correction], demand: null, tolerance }));
    assert.deepEqual(replay, folded);
    assert.notDeepEqual(unchanged, folded);
    assert.equal(folded.find((one) => one.body === 1)!.still, body.still);
    const after = folded.find((one) => one.body === 1)?.coordinates[1];
    for (const second of [0.5, 2, 2.3, 3, 3.9, 5]) {
      const added: number = second < 2 || second > 4 ? 0 : (evaluateStagedCurve(bump, second)[0] ?? 0);
      const expected: number = (evaluateStagedCurve(body.coordinates[1], second)[0] ?? 0) + added;
      assert.ok(Math.abs((evaluateStagedCurve(after, second)[0] ?? 0) - expected) < 1e-9);
    }
  });

  test("disjoint corrections in reverse order read only their own piece and preserve both neighbours", (): void => {
    for (const count of [16, 32, 64]) {
      let visits = 0;
      const pieces = Array.from({ length: count }, (_, start) => ({
        body: 0, holder: -1, interval: { start, end: start + 1 }, place: null, attitude: null,
        coordinates: [curve([start, start + 1], [[start, 1, 0, 0]])], still: new Float64Array(1),
      }));
      const corrections = pieces.map(({ interval, ...piece }) => ({
        ...piece,
        get interval() {
          ++visits;
          return interval;
        },
        coordinates: [curve([interval.start, interval.end], [[1, 0, 0, 0]])],
      })).reverse();
      const folded = acceptStaged(AutoMovieKinematicsMotionFolding.fold({ pieces, corrections, demand: null, tolerance }));
      assert.ok(visits <= 10 * count, `${visits} reads for ${count} pieces`);
      for (const [index, piece] of folded.entries())
        assert.deepEqual(piece.coordinates[0]!.coefficients, Float64Array.of(index + 1, 1, 0, 0));
    }
  });

  test("a curve that does not move becomes a value, and a needless knot goes", (): void => {
    const { pieces } = raiseBoom(60);
    const coordinates = pieces[1]?.coordinates.map((one, number) =>
      (number === 2 ? curve([0, 6], [[33, 0, 0, 0]]) : number === 3 ? curve([0, 2, 6], [[1, 2, 0, 0], [5, 2, 0, 0]]) : one)) ?? [];
    const folded = acceptStaged(AutoMovieKinematicsMotionFolding.fold({
      pieces: pieces.map((one) => (one.body === 1 ? { ...one, coordinates } : one)), corrections: [], demand: null, tolerance,
    })).find((one) => one.body === 1);
    assert.equal(folded?.coordinates[2], null);
    assert.equal(folded?.still[2], 33);
    assert.equal(folded?.coordinates[3]?.times.length, 2);
  });

  /** Compare both sides even where no representable second lies between two knots. */
  const checkSides = (source: IAutoMovieStagedCurve): void => {
    const base: IAutoMovieResolvedPieces = {
      body: 0, holder: -1, interval: { start: source.times[0]!, end: source.times.at(-1)! },
      place: null, attitude: null, coordinates: [source], still: new Float64Array(1),
    };
    const [folded] = acceptStaged(AutoMovieKinematicsMotionFolding.fold({
      pieces: [base], corrections: [], demand: null, tolerance,
    }));
    const result = folded?.coordinates[0];
    assert.ok(result);
    for (const second of source.times)
      for (const side of ["left", "right"] as const) {
        const read = (own: IAutoMovieStagedCurve): Float64Array => {
          const value = new Float64Array(2);
          AutoMovieGeometryCubicPieceOperations.readStagedCurve(own, second, side, value, value.subarray(1));
          return value;
        };
        assert.deepEqual(read(result), read(source), `${side} of ${second} s`);
      }
  };

  test("a short movement keeps its rates even when its travel rounds to zero", (): void => {
    const step = Number.EPSILON;
    for (const row of [[3, 2, 0, 0], [3, 0, 1 / step, 0], [3, 0, 0, 1 / (step * step)]])
      checkSides(curve([1, 1 + step], [row]));
    checkSides(curve([1, 1 + step, 2], [[3, 2, 0, 0], [3 + 2 * step, 2, 1, 0]]));
    checkSides(curve([0, 1], [[1e13, 2, 0, 0]]));
  });

  test("folding retains acceleration and jerk on adjacent seconds after a continued cubic", (): void => {
    for (const count of [16, 32]) {
      const times = Array.from({ length: count + 1 }, (_, i) => i / count);
      const end = 1 + Number.EPSILON;
      for (const bend of [0, 1]) {
        const rows = times.map((at) => [at + bend * at * at, 1 + 2 * bend * at, bend, 0]);
        const fold = (last: number[]): IAutoMovieStagedCurve => {
          const source = curve([...times, end], [...rows.slice(0, -1), last]);
          const [body] = acceptStaged(AutoMovieKinematicsMotionFolding.fold({
            pieces: [{
              body: 0, holder: -1, interval: { start: 0, end }, place: null, attitude: null,
              coordinates: [source], still: new Float64Array(1),
            }],
            corrections: [], demand: null, tolerance,
          }));
          const folded = body?.coordinates[0];
          assert.ok(folded);
          return folded;
        };
        const continued = rows[count]!;
        assert.deepEqual(fold(continued).times, Float64Array.of(0, end));
        const changed = [1 + bend, 1 + 2 * bend, 1, bend];
        const result = fold(changed);
        assert.deepEqual(result.times, Float64Array.of(0, 1, end));
        const right = cubicFrom(result, 0, 1);
        assert.deepEqual([2 * right[2]!, 6 * right[3]!], [2, 6 * bend]);
        assert.deepEqual(cubicFrom(result, 0, 0), Float64Array.from(rows[0]!));
        assert.deepEqual(fold(continued).times, Float64Array.of(0, end));
      }
    }
  });

  test("a distinct rest survives folding on either side of a joint stop", (): void => {
    for (const sign of [1, -1]) {
      const stop: number = sign * 5;
      const beside: number = sign * (5 + 2 ** -50);
      const held = [stop, 0, 0, 0];
      // An endpoint evaluated one ULP beyond the solved stop must not
      // replace the value of the neighbouring stationary interval.
      checkSides(curve([0, 1, 2], [[0, beside, 0, 0], held]));
      checkSides(curve([0, 1, 2], [held, [beside, -beside, 0, 0]]));
      checkSides(curve([0, 1, 2], [[beside, 0, 0, 0], held]));
      const approach = curve([0, 1, 2], [[0, stop, 0, 0], held]);
      const [body] = acceptStaged(AutoMovieKinematicsMotionFolding.fold({
        pieces: [{
          body: 0, holder: -1, interval: { start: 0, end: 2 }, place: null, attitude: null,
          coordinates: [approach], still: new Float64Array(1),
        }],
        corrections: [], demand: null, tolerance,
      }));
      assert.deepEqual(body?.coordinates[0]?.times, Float64Array.of(0, 1));
      assert.deepEqual(evaluateStagedCurve(body?.coordinates[0], 1.5), [stop]);
    }
  });

  test("a new rate distinguishes adjacent cubics through the last instant", (): void => {
    const step = Number.EPSILON;
    const first = [2, 1, 0, 0];
    const last = [3 - 2 * step, 1, 0, 0];
    for (const middle of [[3, -2, 0, 0], [4, -2, 0, 0]]) {
      checkSides(curve([0, 1, 1 + step], [first, middle]));
      checkSides(curve([0, 1, 1 + step, 2], [first, middle, last]));
    }
  });
});

describe("A correction on a laid base", (): void => {
  const tolerance: IAutoMovieTolerance = { distance: 1e-6, angle: 1e-6, time: 1e-6 };
  const curve = (kind: IAutoMovieStagedCurve["kind"], times: readonly number[], coefficients: readonly number[]): IAutoMovieStagedCurve =>
    ({ kind, width: kind === "scalar" ? 1 : kind === "place" ? 3 : 4, times: Float64Array.from(times), coefficients: Float64Array.from(coefficients) });
  /** Up to 1 within a second and back, with no rate at both ends. */
  const bump = [0, 0, 3, -2, 1, 0, -3, 2];
  const still = [0, 0, 0, 0];
  const body = (rig: typeof EXCAVATOR_RIG): IAutoMovieResolvedPieces => {
    const laid = acceptStaged(AutoMovieKinematicsBaseLaying.lay({
      ...stageBases([rig], [[]], [{ from: 0, to: 6, keys: [], root: [0, 1, 3, 6].map((second) => [second, {
        position: { x: second, y: 0, z: second * second }, rotation: { x: 0, y: Math.sin(second / 8), z: 0, w: Math.cos(second / 8) },
      }] as const) }], 6), carried: [],
    }))[0];
    assert.ok(laid);
    return { ...laid, coordinates: laid.coordinates.map((_, index) => (index % 2 === 0 ? curve("scalar", [0, 2.5, 6], [index, 1, 0, 0, index + 2.5, 1, -0.2, 0]) : null)) };
  };
  const correction = (base: IAutoMovieResolvedPieces, start: number, at: readonly number[]): IAutoMovieResolvedPieces => ({
    body: 0, holder: -1, interval: { start, end: start + 2 },
    place: curve("place", [start, start + 1, start + 2], [...bump.slice(0, 4), ...still, ...still, ...bump.slice(4), ...still, ...still]), attitude: null,
    coordinates: base.coordinates.map((_, index) => (at.includes(index) ? curve("scalar", [start, start + 1, start + 2], bump) : null)),
    still: new Float64Array(base.still.length),
  });
  /** A curve stands still outside its knots, so a corrected value needs none over the rest of the time. */
  const values = (own: IAutoMovieStagedCurve | null | undefined, second: number): readonly number[] => {
    assert.ok(own);
    const value = new Float64Array(own.width);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(own, second, "right", value);
    return Array.from(value);
  };
  const read = (one: IAutoMovieResolvedPieces | undefined, second: number): readonly number[] => [
    ...(values(one?.place, second)), ...(values(one?.attitude, second)),
    ...(one?.coordinates ?? []).map((own, index) => (own === null ? one!.still[index]! : values(own, second)[0]!)),
  ];

  test("inside it every number is the sum, and a piece that it does not cut keeps every bit", (): void => {
    for (const rig of [EXCAVATOR_RIG, FOUR_LEGGED_RIG, TWO_LEGGED_RIG]) {
      const base = body(rig);
      const corrections = [correction(base, 0.5, [0, 1]), correction(base, 3.25, [2, 3])];
      const [folded] = acceptStaged(AutoMovieKinematicsMotionFolding.fold({ pieces: [base], corrections, demand: null, tolerance }));
      for (let step: number = 0; step <= 60; step += 1) {
        const second: number = step / 10;
        const [before, after] = [read(base, second), read(folded, second)];
        const active = corrections.find(({ interval }) => second > interval.start && second < interval.end);
        // The first correction begins at 0.5 s, and the last knot of the base before it is at 0 s.
        if (second < 0.5) assert.deepEqual(after, before);
        else if (active === undefined) after.forEach((value, index) => assert.ok(Math.abs(value - before[index]!) < 1e-12));
        else {
          const added = [...values(active.place, second), 0, 0, 0, 0, ...active.coordinates.map((own) => (own === null ? 0 : values(own, second)[0]!))];
          after.forEach((value, index) => assert.ok(Math.abs(value - before[index]! - added[index]!) < 1e-12));
        }
      }
      // A second time there is nothing left to fold, so the body is answered as it came.
      assert.ok(folded);
      assert.equal(acceptStaged(AutoMovieKinematicsMotionFolding.fold({ pieces: [folded], corrections: [], demand: null, tolerance }))[0], folded);
      // Whoever corrects one joint alone leaves the curves of all others where they are.
      const [bent] = acceptStaged(AutoMovieKinematicsMotionFolding.fold({
        pieces: [folded], corrections: [{ ...correction(base, 1, [1]), place: null }], demand: null, tolerance,
      }));
      assert.deepEqual(bent?.coordinates.flatMap((own, index) => (own === folded.coordinates[index] ? [] : [index])), [1]);
      assert.equal(bent?.place, folded.place);
      // A joint without a curve can get another value alone.
      const [shifted] = acceptStaged(AutoMovieKinematicsMotionFolding.fold({
        pieces: [{ ...folded, coordinates: folded.coordinates.map(() => null) }],
        corrections: [{ ...correction(base, 0, []), place: null, interval: folded.interval, still: folded.still.map((_, index) => (index === 1 ? 0.5 : 0)) }],
        demand: null, tolerance,
      }));
      assert.equal(shifted?.still[1], folded.still[1]! + 0.5);
    }
  });

  test("a correction and its opposite leave the numbers of the base", (): void => {
    const base = body(FOUR_LEGGED_RIG);
    const there = correction(base, 1, [0, 1]);
    const negate = (one: IAutoMovieStagedCurve | null): IAutoMovieStagedCurve | null => one && { ...one, coefficients: one.coefficients.map((value) => -value) };
    const back = { ...there, place: negate(there.place), coordinates: there.coordinates.map(negate) };
    const fold = (pieces: readonly IAutoMovieResolvedPieces[], corrections: readonly IAutoMovieResolvedPieces[]): readonly IAutoMovieResolvedPieces[] =>
      acceptStaged(AutoMovieKinematicsMotionFolding.fold({ pieces, corrections, demand: null, tolerance }));
    const count = ([one]: readonly IAutoMovieResolvedPieces[]): readonly number[] => [one?.place, ...(one?.coordinates ?? [])].map((own) => own?.times.length ?? 0);
    const restored = fold(fold([base], [there]), [back]);
    const place = restored[0]!.place!;
    assert.deepEqual(count(restored), count(fold([base], [])), JSON.stringify({
      times: [...place.times], coefficients: [...place.coefficients], original: [...base.place!.coefficients],
    }));
  });

  test("what nobody reads takes no correction, and what is read keeps every bit", (): void => {
    for (const rig of [EXCAVATOR_RIG, FOUR_LEGGED_RIG, TWO_LEGGED_RIG]) {
      const base = body(rig);
      const joints: readonly number[] = [...base.coordinates.keys()];
      const fold = (demand: AutoMovieKinematicsMotionDemand.IDemand | null): IAutoMovieResolvedPieces => {
        const [folded] = acceptStaged(AutoMovieKinematicsMotionFolding.fold({ pieces: [base], corrections: [correction(base, 1, [0, 1, 2])], tolerance, demand }));
        assert.ok(folded);
        return folded;
      };
      const ask = (root: boolean, coordinates: readonly number[]): IAutoMovieResolvedPieces => fold({
        unknowns: [{ unknown: { body: 0, root, coordinates: Int32Array.from(coordinates) }, from: 0, to: 1 }], statements: new Int32Array(0), unread: new Int32Array(0),
      });
      const curves = (one: IAutoMovieResolvedPieces): number => one.coordinates.filter((own) => own !== null).length;
      const whole = fold(null);
      const some = ask(false, [1]);
      // The body is somewhere at every second, so its root stays as it was without the correction.
      assert.deepEqual([some.place, some.attitude], [base.place, base.attitude]);
      assert.notDeepEqual(whole.place, base.place);
      assert.deepEqual(some.coordinates, whole.coordinates.map((own, index) => (index === 1 ? own : null)));
      assert.ok(joints.every((index) => index === 1 || some.still[index] === base.still[index]));
      assert.deepEqual([curves(some), curves(whole)], [1, joints.filter((index) => index < 3 || index % 2 === 0).length]);
      const root = ask(true, []);
      assert.deepEqual([root.place, root.attitude, curves(root)], [whole.place, whole.attitude, 0]);
      assert.deepEqual(ask(true, joints), whole);
    }
  });

  test("the last fold keeps one of several equal passes, also where they climb", (): void => {
    const base = body(TWO_LEGGED_RIG);
    // One pass of 1.5 s with three pieces, which gains `rise` each time.
    const pass = (rise: number): readonly (readonly number[])[] => [[0, 2, 0, 0], [1, 2, -4, 0], [1, 0, 4 * (rise - 1), 0]];
    const passes = (count: number, rise: number, first: number = 0): IAutoMovieStagedCurve => curve(
      "scalar", Array.from({ length: 3 * count + 1 }, (_, knot) => knot / 2),
      Array.from({ length: count }, (_, turn) => pass(rise).flatMap(([value, ...rates], piece) => [value! + turn * rise + (turn === 0 && piece === 0 ? first : 0), ...rates])).flat(),
    );
    const fold = (own: IAutoMovieStagedCurve, last: boolean): IAutoMovieStagedCurve => {
      const [folded] = acceptStaged(AutoMovieKinematicsMotionFolding.fold({
        pieces: [{ ...base, coordinates: base.coordinates.map((_, index) => (index === 0 ? own : null)) }], corrections: [], demand: null, last, tolerance,
      }));
      assert.ok(folded?.coordinates[0]);
      return folded.coordinates[0];
    };
    for (const rise of [0, 5]) {
      const written = passes(4, rise);
      const folded = fold(written, true);
      assert.equal(folded.repeats?.count, 4);
      assert.equal(folded.repeats?.rise[0], rise);
      assert.equal(folded.times.length, 4);
      for (let step: number = 0; step <= 60; step += 1) assert.ok(Math.abs(values(folded, step / 10)[0]! - values(written, step / 10)[0]!) < 1e-12);
      // Another fold leaves it, and one that is not the last writes every pass out.
      assert.deepEqual(fold(folded, true), folded);
      assert.equal(fold(written, false).repeats, undefined);
    }
    // One pass that differs keeps the curve as it is.
    assert.equal(fold(passes(4, 5, 0.01), true).repeats, undefined);
  });

  test("equal knots are one list, and corrections that overlap or stand in another frame are refused", (): void => {
    const base = body(TWO_LEGGED_RIG);
    const [folded] = acceptStaged(AutoMovieKinematicsMotionFolding.fold({ pieces: [base], corrections: [], demand: null, tolerance }));
    assert.ok(folded?.coordinates[0] && folded.coordinates[0].times === folded.coordinates[2]?.times);
    const ask = (corrections: readonly IAutoMovieResolvedPieces[]) => AutoMovieKinematicsMotionFolding.fold({ pieces: [base], corrections, demand: null, tolerance });
    assert.equal(refuseStaged(ask([correction(base, 1, [0]), correction(base, 2, [1])])).length, 1);
    assert.equal(refuseStaged(ask([{ ...correction(base, 1, [0]), holder: 0 }])).length, 1);
  });

  test("corrections of unlike joints lie over each other, and one that moves the same joint is refused", (): void => {
    const base = body(TWO_LEGGED_RIG);
    const joint = (index: number, start: number) => ({ ...correction(base, start, [index]), place: null });
    const fold = (pieces: readonly IAutoMovieResolvedPieces[], corrections: readonly IAutoMovieResolvedPieces[]) =>
      AutoMovieKinematicsMotionFolding.fold({ pieces, corrections, demand: null, tolerance });
    const bends = [joint(0, 1), joint(1, 1), joint(2, 2)];
    const single = bends.reduce<readonly IAutoMovieResolvedPieces[]>((pieces, one) => acceptStaged(fold(pieces, [one])), [base]);
    assert.deepEqual(acceptStaged(fold([base], bends)), single);
    assert.equal(refuseStaged(fold([base], [...bends, joint(1, 2)])).length, 1);

    // Edit and restore parity with untouched curves keeping identity across single-joint edits.
    const initial = acceptStaged(fold([base], [joint(0, 1)]));
    const edited = acceptStaged(fold(initial, [joint(1, 1)]));
    assert.equal(edited[0]!.coordinates[0], initial[0]!.coordinates[0]);
    const restored = acceptStaged(fold([base], [joint(0, 1)]));
    assert.deepEqual(restored, initial);
  });
});
