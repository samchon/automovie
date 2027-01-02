import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingMeasure,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { foldAll } from "../leg-solving/foldAll";
import type { ITimed } from "../leg-solving/ITimed";
import { overlayAdded } from "../leg-solving/overlayAdded";
import { assertKnotSides, hasKnot, readCurveSide } from "../test/trial/curveSides";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { addOver } from "../test/trial/addOver";
import { atMoment } from "../test/trial/atMoment";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import type { IAddedLayer } from "./IAddedLayer";
import { layAdded } from "./layAdded";

const LIFE = { start: 0, end: 4 };
const { angle } = TRIAL_SETTING.tolerance;

/** Two rows of hinges over 4 seconds, with what lies over them. */
const time = (added: readonly IAutoMovieStagingStatement[]): ITimed => timeStaging({
  ...TRIAL_SETTING, id: "rows", end: atMoment("end"),
  bodies: ["mast", "flag"].map((id) => placeBody(id, createRowRig(id, ["low", "high"]), {}, true)),
  statements: [momentAt("begin", 0), momentAt("half", 2), momentAt("end", 4), ...added],
});
/** Number of the first statement that a case adds. */
const NEXT: number = 3;

/** The low hinge of each row goes evenly from 0 to a value, and the high one rests. */
const state = (mast: number, flag: number): readonly IAutoMovieResolvedPieces[] => [mast, flag].map((value, body) => ({
  body, interval: LIFE, holder: -1, place: standCurve("place", [body, 0, 0], LIFE), attitude: null,
  coordinates: [lineCurve("scalar", 0, 4, [0], [value]), null], still: new Float64Array(2),
}));

const readAt = (curve: IAutoMovieStagedCurve | null | undefined, second: number): number => {
  assert.ok(curve, "a curve");
  const value: Float64Array = new Float64Array(1);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "right", value);
  return value[0]!;
};

const WAVE = { type: "wave", period: 1, sines: [{ amplitude: 5, phase: 0 }] } as const;
const whole = spanOf(atMoment("begin"), atMoment("end"));

describe("The layer of the additions", (): void => {
  test.each([1, 32, 64])("%d rows keep their laws when one underlying joint changes", (count): void => {
    const rows = Array.from({ length: count }, (_, i) => `row${i}`);
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "waves", end: atMoment("end"),
      bodies: rows.map((id) => placeBody(id, createRowRig(id, ["low", "high"]), {}, true)),
      statements: [
        momentAt("begin", 0), momentAt("half", 2), momentAt("end", 4),
        ...rows.map((id) => addOver(`lift-${id}`, id, "low", spanOf(atMoment("begin"), atMoment("half")), WAVE, 0.5)),
      ],
    });
    let reads = 0;
    const entries = rows.map((_, i): IAutoMovieResolvedPieces => ({
      ...state(0, 0)[0]!,
      get body() { ++reads; return i; },
      coordinates: [standCurve("scalar", [-80], LIFE), null],
    })).reverse();
    const first = layAdded(timed, entries, null);
    assert.deepEqual(first.findings, []);
    assert.ok(reads > 0 && reads <= 8 * count, `${reads} reads for ${count} bodies`);
    assert.equal(first.pieces.length, count);
    for (const piece of first.pieces)
      for (const [second, expected] of [[0.75, -85], [1.25, -75], [2, -80], [2.6, -80], [3, -80]] as const)
        near(readAt(piece.coordinates[0], second), expected, 0.05, `over the rest at ${second}`);
    const moved = entries.slice();
    moved[0] = { ...entries[0]!, coordinates: [standCurve("scalar", [-40], LIFE), null] };
    reads = 0;
    const next = layAdded(timed, moved, first);
    assert.ok(reads <= 12 * count, `${reads} reads at a replay`);
    const laws = new Map(next.written!.laws);
    assert.equal(laws.size, count);
    assert.equal(next.written!.laws.length, count);
    for (const [number, law] of first.written!.laws)
      assert.equal(laws.get(number), law);
    assert.equal(next.pieces.filter((piece, index) => piece !== first.pieces[index]).length, 1);
    near(readAt(next.pieces[0]!.coordinates[0], 0.75), -45, 0.05, "over the changed rest");
    assert.deepEqual(next.pieces, layAdded(timed, moved, null).pieces);
  });

  test("it lies over the stated movement, and only where it is asked", (): void => {
    const stated = state(40, 20);
    const layer: IAddedLayer = layAdded(time([addOver("sways", "mast", "low", whole, WAVE)]), stated, null);
    assert.deepEqual(layer.parts.map(({ statement, body, coordinate }) => [statement, body, coordinate]), [[NEXT, 0, 0]]);
    const played = overlayAdded(stated, layer);
    for (const second of [0, 0.25, 1.6, 3.75])
      near(readAt(played[0]!.coordinates[0], second), 10 * second + 5 * Math.sin(2 * Math.PI * second), 2 * angle, `mast at ${second} s`);
    assert.equal(played[0]!.coordinates[1], null);
    assert.equal(played[1], stated[1]);
    near(readAt(stated[0]!.coordinates[0], 0.25), 2.5, angle / 8, "the stated movement");
    assert.deepEqual(layer.tolerances.map((own) => [...own]), [[angle, angle], [angle, angle]]);
  });

  test("without additions the stated movement is what is played", (): void => {
    const stated = state(40, 20);
    assert.equal(overlayAdded(stated, layAdded(time([]), stated, null)), stated);
  });

  test("a new way of a root lays nothing anew and stays under the additions", (): void => {
    const timed = time([addOver("sways", "mast", "low", whole, WAVE)]);
    const stated = state(40, 20);
    const layer = layAdded(timed, stated, null);
    const place = standCurve("place", [7, 0, 0], LIFE);
    const moved = stated.map((one) => ({ ...one, place }));
    assert.equal(layAdded(timed, moved, layer), layer);
    assert.equal(overlayAdded(moved, layer)[0]!.place, place);
    // The flag is neither changed nor read.
    assert.equal(layAdded(timed, [stated[0]!, state(40, -30)[1]!], layer), layer);
  });

  test("a new way of the coordinate that is ahead moves the one that trails", (): void => {
    const lag = { type: "lag", of: { body: "mast", of: "low", axis: "turn" }, delay: 1 } as const;
    const timed = time([addOver("trails", "flag", "low", whole, lag)]);
    const first = layAdded(timed, state(40, 40), null);
    // It is where the mast was a second ago, which began at 0.
    near(readAt(overlayAdded(state(40, 40), first)[1]!.coordinates[0], 3), 20, 2 * angle, "behind the first way");
    const next = layAdded(timed, state(80, 40), first);
    assert.notEqual(next, first);
    assert.notEqual(new Map(next.written!.laws).get(NEXT), new Map(first.written!.laws).get(NEXT));
    near(readAt(overlayAdded(state(80, 40), next)[1]!.coordinates[0], 3), 10, 2 * angle, "behind the second way");
  });

  test("the size of an addition follows a measure of the movement below", (): void => {
    const lowOf = (body: string) => ({ body, of: "low", axis: "turn" });
    const factors = [{ at: 0, factor: 0 }, { at: 40, factor: 1 }];
    const following = (measure: IAutoMovieStagingMeasure): IAutoMovieStagingStatement => ({ ...addOver("sways", "flag", "low", whole, WAVE), follows: { measure, factors } });
    const timed = time([following({ type: "coordinate", coordinate: lowOf("mast") })]);
    const stated = state(40, 20);
    const layer = layAdded(timed, stated, null);
    assert.deepEqual([layer.findings, layer.follows.map(({ addition }) => addition)], [[], [NEXT]]);
    for (const second of [0.25, 1.75, 3.25])
      near(readAt(overlayAdded(stated, layer)[1]!.coordinates[0], second), 5 * second + 5 * Math.sin(2 * Math.PI * second) * (second / 4), 2 * angle, `flag at ${second} s`);
    // The factor is wrong by no more than what the tolerance leaves for a sway of 5 degrees.
    for (const second of [0.5, 1.3, 2.9]) near(readAt(layer.follows[0]!.values, second), 10 * second, (angle / 5) * 40, `the measure at ${second} s`);
    // It is read again when any way is another one, and else it stays.
    assert.equal(layAdded(timed, state(40, 20).map((one, body) => ({ ...one, place: stated[body]!.place, coordinates: stated[body]!.coordinates })), layer), layer);
    assert.notEqual(layAdded(timed, state(80, 20), layer), layer);
    // The mast sways with its own turn, and no statement joins the flag to it.
    const alone = time([{ ...addOver("sways", "mast", "low", whole, WAVE), follows: { measure: { type: "coordinate", coordinate: lowOf("mast") }, factors } }]);
    const mast = layAdded(alone, stated, null);
    assert.equal(layAdded(alone, [stated[0]!, state(40, -30)[1]!], mast), mast);
    assert.notEqual(layAdded(alone, [{ ...stated[0]!, place: standCurve("place", [7, 0, 0], LIFE) }, stated[1]!], mast), mast);

    // Nothing states how strong the mast is, so the flag sways by its whole size and that is told.
    const unknown = layAdded(time([following({ type: "effort", coordinate: lowOf("mast") })]), stated, null);
    assert.deepEqual([unknown.follows, unknown.parts.length], [[], 1]);
    assert.ok(unknown.findings.some(({ kind, segments }) => kind === "missing" && segments[1] === NEXT));
  });

  test("an edit reads again only the measure that hangs on the edited row", (): void => {
    const ids = ["near", "swung", "far", "waved"];
    const factors = [{ at: 0, factor: 0 }, { at: 40, factor: 1 }];
    const following = (id: string, body: string, of: string): IAutoMovieStagingStatement => ({
      ...addOver(id, body, "low", whole, WAVE),
      follows: { measure: { type: "coordinate", coordinate: { body: of, of: "low", axis: "turn" } }, factors },
    });
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "pairs", end: atMoment("end"),
      bodies: ids.map((id) => placeBody(id, createRowRig(id, ["low", "high"]), {}, true)),
      statements: [
        momentAt("begin", 0), momentAt("half", 2), momentAt("end", 4),
        following("sways", "swung", "near"), following("waves", "waved", "far"),
      ],
    });
    const stated: readonly IAutoMovieResolvedPieces[] = ids.map((_, body) => ({ ...state(20 + body, 0)[0]!, body }));
    const first = layAdded(timed, stated, null);
    assert.deepEqual([first.findings, first.follows.map(({ addition }) => addition)], [[], [NEXT, NEXT + 1]]);
    const edited = stated.map((one, body) => (body === 0
      ? { ...one, coordinates: [lineCurve("scalar", 0, 4, [0], [30]), null] }
      : one));
    const next = layAdded(timed, edited, first);
    assert.notEqual(next.follows[0], first.follows[0]);
    assert.equal(next.follows[1], first.follows[1]);
    // What is kept and what is read again are what a layer without one before it reads.
    const clean = layAdded(timed, edited, null);
    assert.deepEqual(next.follows, clean.follows);
    assert.deepEqual(next.pieces, clean.pieces);
    near(readAt(next.follows[0]!.values, 4), 30, 40 * angle / 5, "the edited measure");
  });

  test("a wave follows cumulative travel through a reversal and an edit", () => {
    const timed = time([{
      ...addOver("sways", "flag", "low", whole, WAVE),
      follows: {
        measure: { type: "travel", frame: { type: "body", body: "mast" }, in: { type: "world" }, since: atMoment("begin") },
        factors: [{ at: 0, factor: 0 }, { at: 2, factor: 1 }],
      },
    }]);
    const stated = state(0, 0);
    const pieces = (speed: number): readonly IAutoMovieResolvedPieces[] => [{
      ...stated[0]!, attitude: standCurve("attitude", [0, 0, 0, 1], LIFE), place: {
        kind: "place", width: 3, times: Float64Array.of(0, 4),
        coefficients: Float64Array.of(0, speed, -speed / 4, 0, 0, 0, 0, 0, 0, 0, 0, 0),
      },
    }, stated[1]!];
    const below = { led: [{ body: 0, interval: LIFE }], masses: [] };
    const original = pieces(1);
    const first = layAdded(timed, original, null, below);
    assert.equal(layAdded(timed, original, first, { led: [{ body: 0, interval: { ...LIFE } }], masses: [] }), first);
    const released = layAdded(timed, original, first);
    assert.deepEqual(released, layAdded(timed, original, null));
    near(readAt(released.follows[0]!.values, 4), 0, TRIAL_SETTING.tolerance.distance, "standing root");
    assert.deepEqual(layAdded(timed, original, released, below), first);
    const edited = pieces(0.5);
    const half = layAdded(timed, edited, first, below);
    assert.deepEqual(layAdded(timed, original, half, below).follows, first.follows);
    for (const [layer, base, speed] of [[first, original, 1], [half, edited, 0.5]] as const) {
      assert.deepEqual(layer.findings, []);
      const distance = layer.follows[0]!.values;
      assert.deepEqual([...distance.times], [0, 2, 4]);
      const played = overlayAdded(base, layer)[1]!.coordinates[0];
      for (let i = 0; i <= 256; ++i) {
        const t = i / 64;
        const way = speed * (1 + (t - 2) * Math.abs(t - 2) / 4);
        near(readAt(distance, t), way, TRIAL_SETTING.tolerance.distance, "travel");
        near(readAt(played, t), 5 * Math.sin(2 * Math.PI * t) * way / 2, 2 * angle, "wave");
      }
    }
  });

  test("a new way of one body writes nothing again for another one", (): void => {
    const timed = time([addOver("sways", "mast", "low", whole, WAVE), addOver("waves", "flag", "low", whole, WAVE)]);
    const stated = state(40, 20);
    const first = layAdded(timed, stated, null);
    const moved = [state(80, 20)[0]!, stated[1]!];
    const next = layAdded(timed, moved, first);
    assert.equal(next.pieces[1], first.pieces[1]);
    assert.equal(next.parts[1], first.parts[1]);
    // What is written again is what a layer without one before it writes.
    assert.deepEqual(next.pieces, layAdded(timed, moved, null).pieces);
  });

  test("a lag has a finite factor budget when the largest factor cancels its leader", () => {
    const follows = {
      measure: { type: "coordinate", coordinate: { body: "mast", of: "high", axis: "turn" } },
      factors: [{ at: 0, factor: 0 }, { at: 1, factor: 1 }],
    } as const;
    const leader = { body: "mast", of: "low", axis: "turn" };
    const timed = time([
      { ...addOver("cancel", "mast", "low", whole, {
        type: "keys", curve: { keys: [{ at: atMoment("begin"), value: 0 }, { at: atMoment("end"), value: -4 }] },
      }), follows },
      { ...addOver("trail", "flag", "low", whole, { type: "lag", of: leader, delay: 0.2 }), follows },
    ]);
    const layer = layAdded(timed, state(4, 0), null);
    const limit = layer.factors!.find(({ addition }) => addition === NEXT + 1)!.factor;
    assert.ok(limit > 0 && limit * 0.2 <= angle);
  });

  test("a different requested precision rebuilds the layer at the same seconds", () => {
    const timed = time([addOver("sways", "mast", "low", whole, WAVE)]);
    const pieces = state(40, 20);
    const first = layAdded(timed, pieces, null);
    const staging = timed.staging.staging;
    const finer = { ...timed, staging: { ...timed.staging, staging: {
      ...staging, tolerance: { ...staging.tolerance, angle: angle / 4 },
    } } };
    const next = layAdded(finer, pieces, first);
    assert.notEqual(next, first);
    assert.deepEqual(next, layAdded(finer, pieces, null));
    assert.deepEqual(next.tolerances.map((values) => [...values]), [[angle / 4, angle / 4], [angle / 4, angle / 4]]);
  });

  test("other seconds need another layer", (): void => {
    const added = [addOver("sways", "mast", "low", whole, WAVE)];
    const stated = state(40, 20);
    const layer = layAdded(time(added), stated, null);
    assert.notEqual(layAdded(time(added), stated, layer), layer);
  });

  test("a manner is drawn with a seed alone", (): void => {
    const manner = (seed: number | undefined): IAutoMovieStagingStatement => ({
      type: "manner", id: "loose", body: "mast", during: whole, shift: { free: 3 },
      ...(seed === undefined ? {} : { seed }),
    });
    assert.deepEqual(layAdded(time([manner(undefined)]), state(40, 20), null).parts, []);
    assert.deepEqual(layAdded(time([manner(1)]), state(40, 20), null).parts.map(({ body, coordinate }) => [body, coordinate]), [[0, 0], [0, 1]]);
  });

  test("what is wrong with one is told at its statement, and the others lie as before", (): void => {
    const jumps = addOver("jumps", "mast", "high", spanOf(atMoment("half"), atMoment("end")), { ...WAVE, sines: [{ amplitude: 5, phase: 0.25 }] });
    const alone = layAdded(time([addOver("sways", "mast", "low", whole, WAVE)]), state(40, 20), null);
    const both = layAdded(time([addOver("sways", "mast", "low", whole, WAVE), jumps]), state(40, 20), null);
    assert.deepEqual(both.findings.map(({ segments }) => segments), [["statements", NEXT + 1]]);
    assert.deepEqual(both.parts[0], alone.parts[0]);
  });

  test("wave additions stay tightly discretized without lowering jump-warning thresholds", (): void => {
    const stated = state(0, 0);
    const smallJump = addOver("small", "mast", "high", spanOf(atMoment("half"), atMoment("end")), {
      type: "wave",
      period: 1,
      sines: [{ amplitude: 0.4 * angle, phase: 0.25 }],
    });
    const layer = layAdded(time([addOver("sways", "mast", "low", whole, WAVE), smallJump]), stated, null);
    // A 0.4 * angle jump is still below full staging tolerance, so no jump warning is emitted.
    assert.deepEqual(layer.findings, []);
    const played = overlayAdded(stated, layer);
    for (const [second, expected] of [
      [0.125, 5 * Math.SQRT1_2],
      [0.375, 5 * Math.SQRT1_2],
      [0.625, -5 * Math.SQRT1_2],
      [0.875, -5 * Math.SQRT1_2],
      [1.75, -5],
    ] as const)
      near(readAt(played[0]!.coordinates[0], second), expected, 0.1 * angle, `tight wave at ${second} s`);
  });

  test("selective measures count shared setup and distinguish one trace from two", (): void => {
    const ids = ["near", "swung", "far", "waved"];
    const factors = [{ at: 0, factor: 0 }, { at: 40, factor: 1 }];
    const following = (id: string, body: string, of: string): IAutoMovieStagingStatement => ({
      ...addOver(id, body, "low", whole, WAVE),
      follows: { measure: { type: "coordinate", coordinate: { body: of, of: "low", axis: "turn" } }, factors },
    });
    const base = timeStaging({
      ...TRIAL_SETTING, id: "counts", end: atMoment("end"),
      bodies: ids.map((id) => placeBody(id, createRowRig(id, ["low", "high"]), {}, true)),
      statements: [
        momentAt("begin", 0), momentAt("half", 2), momentAt("end", 4),
        following("sways", "swung", "near"), following("waves", "waved", "far"),
      ],
    });
    const calls = { motion: 0, staging: 0 };
    const timed: ITimed = {
      ...base,
      passes: {
        ...base.passes,
        prepareSurfaces: (stage) => {
          if ((stage as { readonly type?: string }).type === "staged-motion") calls.motion += 1;
          else calls.staging += 1;
          return base.passes.prepareSurfaces(stage);
        },
      },
    };
    const draft = vi.spyOn(AutoMovieKinematicsMotionWriting, "draft");
    try {
      const stated: readonly IAutoMovieResolvedPieces[] = ids.map((_, body) => ({ ...state(20 + body, 0)[0]!, body }));
      const first = layAdded(timed, stated, null);
      assert.equal(first.follows.length, 2);
      assert.equal(draft.mock.calls.length, 1);
      assert.deepEqual(calls, { motion: 1, staging: 1 });
      // Unchanged sources keep the layer by identity and read nothing again.
      draft.mockClear();
      calls.motion = 0; calls.staging = 0;
      assert.equal(layAdded(timed, stated, first), first);
      assert.equal(draft.mock.calls.length, 0);
      assert.deepEqual(calls, { motion: 0, staging: 0 });
      // One edited source recomputes one trace; the other keeps its identity.
      const one = stated.map((entry, body) => (body === 0
        ? { ...entry, coordinates: [lineCurve("scalar", 0, 4, [0], [30]), null] }
        : entry));
      draft.mockClear();
      calls.motion = 0; calls.staging = 0;
      const next = layAdded(timed, one, first);
      assert.notEqual(next.follows[0], first.follows[0]);
      assert.equal(next.follows[1], first.follows[1]);
      assert.equal(draft.mock.calls.length, 1);
      assert.deepEqual(calls, { motion: 1, staging: 1 });
      const clean = layAdded(timed, one, null);
      assert.deepEqual(next.follows, clean.follows);
      assert.deepEqual(next.pieces, clean.pieces);
      // Two edited sources recompute two traces over the same shared setup.
      const two = one.map((entry, body) => (body === 0
        ? { ...entry, coordinates: [lineCurve("scalar", 0, 4, [0], [35]), null] }
        : body === 2
          ? { ...entry, coordinates: [lineCurve("scalar", 0, 4, [0], [25]), null] }
          : entry));
      draft.mockClear();
      calls.motion = 0; calls.staging = 0;
      const both = layAdded(timed, two, next);
      assert.notEqual(both.follows[0], next.follows[0]);
      assert.notEqual(both.follows[1], next.follows[1]);
      assert.equal(draft.mock.calls.length, 1);
      assert.deepEqual(calls, { motion: 1, staging: 1 });
      assert.deepEqual(both.follows, layAdded(timed, two, null).follows);
    } finally {
      draft.mockRestore();
    }
  });

  test("an addition measure under a lock or release stays on the stated layer", (): void => {
    const factors = [{ at: 0, factor: 0 }, { at: 40, factor: 1 }];
    const sways: IAutoMovieStagingStatement = {
      ...addOver("sways", "flag", "low", whole, WAVE),
      follows: { measure: { type: "coordinate", coordinate: { body: "mast", of: "low", axis: "turn" } }, factors },
    };
    const stated = state(40, 20);
    const lock = (id: string, from: "begin" | "half", to: "half" | "end"): IAutoMovieStagingStatement => ({
      type: "lock", id, during: spanOf(atMoment(from), atMoment(to)),
      coordinates: [{ body: "mast", of: "low", axis: "turn" }],
    });
    const timedPlain = time([sways]);
    const timedLocked = time([sways, lock("held", "begin", "half")]);
    const plain = layAdded(timedPlain, stated, null);
    const locked = layAdded(timedLocked, stated, null);
    assert.deepEqual(locked.follows, plain.follows);
    assert.deepEqual(locked.pieces, plain.pieces);
    assert.equal(locked.follows.length, 1);
    const values = locked.follows[0]!.values;
    const synthetic: readonly IAutoMovieResolvedPieces[] = [{
      body: 0, interval: LIFE, holder: -1,
      place: standCurve("place", [0, 0, 0], LIFE), attitude: standCurve("attitude", [0, 0, 0, 1], LIFE),
      coordinates: [values], still: new Float64Array(1),
    }];
    assertKnotSides({ pieces: synthetic, staging: timedLocked.staging, passes: timedLocked.passes, body: 0, seconds: [2] });
    for (const side of ["left", "right"] as const) {
      const read = readCurveSide(values, 2, side);
      near(read.values[0]!, 20, 40 * angle / 5, `the locked-layer measure at 2 s ${side}`);
      near(read.rates[0]!, 10, 40 * angle / 5, `the locked-layer rate at 2 s ${side}`);
    }
    // An unrelated lock edit keeps the layer; a followed curve edit recomputes it.
    assert.equal(layAdded(timedLocked, stated, locked), locked);
    const editedLock = time([sways, lock("held", "half", "end")]);
    assert.equal(layAdded(editedLock, stated, locked), locked);
    const reordered = time([lock("held", "half", "end"), sways]);
    const shifted = layAdded(reordered, stated, locked);
    assert.notEqual(shifted, locked);
    assert.equal(shifted.follows[0]!.addition, NEXT + 1);
    assert.deepEqual(shifted, layAdded(reordered, stated, null));
    const changed = time([{ ...sways, follows: {
      measure: { type: "coordinate", coordinate: { body: "mast", of: "low", axis: "turn" } },
      factors: [{ at: 0, factor: 0 }, { at: 80, factor: 1 }],
    } }, lock("held", "half", "end")]);
    const rescaled = layAdded(changed, stated, locked);
    assert.notEqual(rescaled, locked);
    assert.deepEqual(rescaled, layAdded(changed, stated, null));
    const edited = state(80, 20);
    const again = layAdded(editedLock, edited, locked);
    assert.notEqual(again.follows[0], locked.follows[0]);
    assert.deepEqual(again.follows, layAdded(editedLock, edited, null).follows);
    // A release on the stated layer changes neither the measure nor the layer.
    const release: IAutoMovieStagingStatement = {
      type: "release", id: "loose", during: whole, body: "flag", joints: ["low"],
    };
    const timedRelease = time([sways, release]);
    const released = layAdded(timedRelease, stated, null);
    assert.equal(layAdded(timedRelease, stated, released), released);
    assert.deepEqual(released.follows, plain.follows);
    assert.deepEqual(released.pieces, plain.pieces);
    assert.equal(layAdded(time([sways, release]), stated, released), released);
    // A support measure with no masses or contacts is told as missing and lays nothing.
    const support: IAutoMovieStagingStatement = {
      ...addOver("lifts", "flag", "low", whole, WAVE),
      follows: { measure: { type: "support", bodies: ["flag"] }, factors },
    };
    const unsupported = layAdded(time([support]), stated, null);
    assert.deepEqual(unsupported.follows, []);
    assert.ok(unsupported.findings.length > 0);
    assert.ok(unsupported.findings.every(({ segments }) => segments.includes(NEXT) && segments.includes("follows")));
  });

  test("a followed measure crosses an earlier knot and ignores later corrections", (): void => {
    const factors = [{ at: 0, factor: 0 }, { at: 40, factor: 1 }];
    const timed = time([{
      ...addOver("sways", "flag", "low", whole, WAVE),
      follows: { measure: { type: "coordinate", coordinate: { body: "mast", of: "low", axis: "turn" } }, factors },
    }]);
    // The mast moves at 10 degrees per second over two pieces with a knot at 1.5 s.
    const knotted: IAutoMovieResolvedPieces = {
      ...state(0, 0)[0]!,
      coordinates: [{
        kind: "scalar", width: 1, times: Float64Array.of(0, 1.5, 4),
        coefficients: Float64Array.of(0, 10, 0, 0, 15, 10, 0, 0),
      }, null],
    };
    const stated = [knotted, state(0, 0)[1]!];
    const layer = layAdded(timed, stated, null);
    assert.equal(layer.follows.length, 1);
    const values = layer.follows[0]!.values;
    const synthetic: readonly IAutoMovieResolvedPieces[] = [{
      body: 0, interval: LIFE, holder: -1,
      place: standCurve("place", [0, 0, 0], LIFE), attitude: standCurve("attitude", [0, 0, 0, 1], LIFE),
      coordinates: [values], still: new Float64Array(1),
    }];
    assert.ok(hasKnot(synthetic, 0, 1.5), "the measure has the earlier knot");
    assertKnotSides({ pieces: synthetic, staging: timed.staging, passes: timed.passes, body: 0, seconds: [1.5] });
    for (const side of ["left", "right"] as const) {
      const read = readCurveSide(values, 1.5, side);
      near(read.values[0]!, 15, 40 * angle / 5, `the measure at 1.5 s ${side}`);
      near(read.rates[0]!, 10, 40 * angle / 5, `the measure rate at 1.5 s ${side}`);
    }
    // A correction folded later does not contaminate or repeat the addition's measure.
    const correction: IAutoMovieResolvedPieces = {
      ...state(0, 0)[0]!,
      coordinates: [standCurve("scalar", [5], { start: 1, end: 2 }), null],
    };
    const foldedResult = foldAll(timed, overlayAdded(stated, layer), [correction]);
    assert.ok(foldedResult.success, foldedResult.success ? "" : JSON.stringify(foldedResult.errors));
    const folded = foldedResult.value;
    assert.equal(layer.follows[0]!.values, values);
    near(readAt(values, 1.25), 12.5, 40 * angle / 5, "the measure without the correction");
    const atQuarter = (body: number) => folded.find((piece) => piece.body === body &&
      piece.interval.start <= 1.25 && piece.interval.end > 1.25)!.coordinates[0]!;
    for (const side of ["left", "right"] as const) {
      const mast = readCurveSide(atQuarter(0), 1.25, side);
      const flag = readCurveSide(atQuarter(1), 1.25, side);
      near(mast.values[0]!, 17.5, 1e-9, "mast plus correction");
      near(mast.rates[0]!, 10, 1e-9, "constant correction leaves mast speed unchanged");
      // At the sine peak only the derivative of the factor contributes.
      near(flag.values[0]!, 1.5625, angle, "flag follows the uncorrected mast");
      near(flag.rates[0]!, 1.25, angle, "flag rate at a wave peak");
    }
    near(readAt(folded[0]!.coordinates[0], 1.25), 12.5 + 5 * Math.sin(2 * Math.PI * 1.25) * 12.5 / 40 + 5, 3 * angle, "the folded sum");
    assert.equal(layAdded(timed, stated, layer), layer);
    const edited = [{ ...knotted, coordinates: [lineCurve("scalar", 0, 4, [0], [20]), null] }, stated[1]!];
    const again = layAdded(timed, edited, layer);
    assert.notEqual(again.follows[0], layer.follows[0]);
    assert.deepEqual(again.follows, layAdded(timed, edited, null).follows);
    near(readAt(again.follows[0]!.values, 3), 15, 40 * angle / 5, "the edited measure");
  });
});
