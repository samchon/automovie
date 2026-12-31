import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionTake,
  IAutoMovieSequence,
  IAutoMovieSequenceShot,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IBinding } from "../binding/IBinding";
import type { filmQueries } from "../binding/filmQueries";
import { exposure } from "../camera/exposure";
import { placeCamera } from "../camera/placeCamera";
import { projection } from "../camera/projection";
import type { ISourceRange } from "../edit-clock/ISourceRange";
import { exactSeconds } from "../edit-clock/exactSeconds";
import { layoutEdit } from "../edit-clock/layoutEdit";
import { ProductionReader } from "../reader/ProductionReader";
import { prepareProduction } from "../reader/prepareProduction";
import { postMotion } from "../test/staged/postMotion";
import { readTake } from "./readTake";
import { resolveAnchor } from "./resolveAnchor";
import { takePrefix } from "./takePrefix";

test("retains the versioned artifact and refuses duplicate or escaping identities", (): void => {
  const take: IAutoMovieMotionTake = {
    version: 1, production: "p", take: "a", replay: "authored", source: { module: "scene.ts", export: "scene" },
    provenance: { files: [{ path: "scene.ts", sha256: "1".repeat(64) }], providers: [], seeds: [] },
    anchor: { entry: 0, sequence: "s", shot: "a", side: "after", sourceSeconds: 0, outputSeconds: 0 },
  };
  const encode = (value: unknown): Uint8Array => new TextEncoder().encode(JSON.stringify(value));
  assert.deepEqual(readTake(encode(take)).value, take);
  assert.equal(readTake(new Uint8Array([255])).success, false);
  assert.equal(readTake(encode({ ...take, version: 2 })).success, false);
  assert.equal(readTake(encode({ ...take, source: { ...take.source, module: "../scene.ts" } })).success, false);
  assert.equal(readTake(encode({ ...take, provenance: { ...take.provenance,
    files: [...take.provenance.files, ...take.provenance.files] } })).success, false);
});

test("distinguishes a repeated shot's cut limits and absolute performance origin", (): void => {
  const play: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequenceShot> = { type: "play", id: "a",
    shot: { type: "reference", target: "shot", id: "same" }, transition: null, trim: null, playbackRate: 2 };
  const sequence: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence> = {
    type: "sequence", name: null, id: "s", entries: [play, { ...play, id: "b" }], rate: { numerator: 24, denominator: 1 },
  };
  const source: ISourceRange = { start: exactSeconds(4), end: exactSeconds(6), events: [] };
  const edit: ReturnType<typeof layoutEdit> = layoutEdit(sequence, new Map([["a", source], ["b", source]]));
  assert.ok(edit.success);
  assert.equal(resolveAnchor(edit.value, undefined, 1).success, false);
  assert.equal(resolveAnchor(edit.value, undefined, 1, "before").value?.filmSecond, 6);
  assert.equal(resolveAnchor(edit.value, undefined, 1, "after").value?.saved.entry, 1);
  assert.equal(resolveAnchor(edit.value, "b", 1.5).value?.saved.sourceSeconds, 1);
  assert.equal(resolveAnchor(edit.value, 0, 1.5).success, false);
  // Inside a play both sides are one, so the side before is read as after and told.
  const inside: ReturnType<typeof resolveAnchor> = resolveAnchor(edit.value, "b", 1.5, "before");
  assert.deepEqual(inside.value, resolveAnchor(edit.value, "b", 1.5, "after").value);
  assert.deepEqual(inside.warnings?.map(({ segments }) => segments), [["side"]]);
  assert.equal(resolveAnchor(edit.value, undefined, 1, "before").warnings, undefined);
});

test("prepareProduction indexes declared requiredEvents linearly and handles missing, duplicate and staged ids", (): void => {
  const origin = { x: 0, y: 0, z: 0 };
  const motion = postMotion(origin, origin);
  const queries: ReturnType<typeof filmQueries> = {
    projection: (_req, lens) => ({ success: true, value: projection(lens)! }),
    exposure: (_req, input) => ({ success: true, value: exposure(input) }),
    placement: (_req, key) => ({ success: true, value: placeCamera(key) }),
  };

  for (const count of [8, 16]) {
    const events = [
      ...Array.from({ length: count }, (_, i) => ({ id: `ev-${i}`, second: exactSeconds((i + 1) / (count + 2)) })),
      // Duplicate declared id "dup" (multiplicity 2 must fail requiredEvents).
      { id: "dup", second: exactSeconds(0.25) },
      { id: "dup", second: exactSeconds(0.5) },
    ];
    const motionWithStaged = {
      ...motion,
      events: [{
        second: 0.4,
        statement: { path: ["step"], passes: [] },
        kind: "begin" as const,
        bodies: Int32Array.of(0),
        relation: -1,
        normal: null,
        point: origin,
        impulse: null,
        speed: null,
      }],
    };
    let requiredIdReads: number = 0;
    const requiredList = Array.from({ length: count }, (_, i) => `ev-${i}`);
    requiredList.push("dup", "missing", "step@begin");
    const trackedRequired = new Proxy(requiredList, {
      get(target, prop, receiver): unknown {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++requiredIdReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const sequence: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence> = {
      id: "seq",
      name: null,
      type: "sequence",
      rate: { numerator: 24, denominator: 1 },
      entries: [{
        type: "play",
        id: "play-0",
        shot: { type: "reference", target: "shot", id: "shot-0" },
        trim: { type: "seconds", start: 0, duration: 1 },
        playbackRate: 1,
        transition: null,
        requiredEvents: trackedRequired,
      }],
    };
    const source: ISourceRange = { start: exactSeconds(0), end: exactSeconds(4), events };
    const laid = layoutEdit(sequence, new Map([["play-0", source]]));
    assert.ok(laid.success);
    const binding: IBinding = {
      selection: { target: "shot", id: "shot-0" },
      scene: { target: "scene", id: "sc" },
      sceneName: null,
      staging: {
        selection: { target: "staging", id: "st" },
        tolerance: { distance: 0.01, angle: 0.1, time: 0.001 },
        replaces: new Map(),
        grounds: new Set(),
        asked: { staging: { target: "staging", id: "st" } },
        compiled: { motion: motionWithStaged, report: { statements: [] } as unknown as IBinding["staging"]["compiled"]["report"] },
      },
      before: [],
      environment: null,
      models: [],
      shot: {
        type: "shot",
        id: "shot-0",
        name: null,
        source: { start: { type: "second", seconds: 0 }, end: { type: "second", seconds: 4 } },
        subjects: [],
        editorialMarkers: [],
        practicalSurfaces: [],
        surfaceGraphics: [],
        fonts: [],
        flames: [],
        events: events.map(({ id }, i) => ({
          id,
          kind: "arrival" as const,
          subjects: ["post"],
          at: { type: "second" as const, seconds: (i + 1) / (count + 4) },
        })),
        placement: { type: "fixed", frame: { position: { x: 0, y: 0, z: 4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        solve: { type: "track" },
        lens: { focalLength: 50, sensorWidth: 36, sensorHeight: 24, shiftX: 0, shiftY: 0, near: 0.1, far: 100 },
        focus: { type: "distance", metres: 4 },
        exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
        adjustments: [],
        clearance: { type: "refuse", radius: 0.1 },
        lightSet: null,
      },
      range: source,
    };
    const result = prepareProduction({} as unknown as IAutoMovieCompilerRequest, queries, {
      sequence,
      edit: laid.value,
      bindings: new Map([["play-0", binding]]),
    });
    assert.ok(!result.success);
    // Only dup, missing, and staged-only event "step@begin" fail requiredEvents; all count declared events pass.
    assert.deepEqual(
      result.errors.map(({ segments, value }) => [segments, value]),
      [
        [["entries", 0, "requiredEvents", count], "dup"],
        [["entries", 0, "requiredEvents", count + 1], "missing"],
        [["entries", 0, "requiredEvents", count + 2], "step@begin"],
      ],
    );
    assert.equal(requiredIdReads, count + 3);
  }
});

test("takePrefix binary-searches past future events and preserves occurrence membership across both cut sides", (): void => {
  for (const count of [8, 16]) {
    const playA: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequenceShot> = {
      type: "play",
      id: "a",
      shot: { type: "reference", target: "shot", id: "same" },
      transition: null,
      trim: { type: "seconds", start: 0, duration: 1 },
      playbackRate: 1,
    };
    const playB: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequenceShot> = {
      ...playA,
      id: "b",
    };
    const seq: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence> = {
      type: "sequence",
      name: null,
      id: "s",
      entries: [playA, playB],
      rate: { numerator: 24, denominator: 1 },
    };
    const src: ISourceRange = { start: exactSeconds(0), end: exactSeconds(2), events: [] };
    const laid = layoutEdit(seq, new Map([["a", src], ["b", src]]));
    assert.ok(laid.success);

    let futureSecondReads: number = 0;
    let visibleIdReads: number = 0;
    const events: IAutoMovieCompilerFilm.IEvent[] = [
      // Visible declared event on entry "a" at t = 0.5, plus a staged event at t = 0.75.
      {
        get id(): string { ++visibleIdReads; return "shared"; },
        entryId: "a", shotId: "same", shotSecond: 0.5, filmSecond: 0.5, productionSecond: 0.5, frame: 12,
      },
      {
        id: "step@begin",
        entryId: "a", shotId: "same", shotSecond: 0.75, filmSecond: 0.75, productionSecond: 0.75, frame: 18,
        staged: {
          second: 0.75, statement: { path: ["step"], passes: [] }, kind: "begin",
          bodies: Int32Array.of(0), relation: -1, normal: null, point: { x: 0, y: 0, z: 0 }, impulse: null, speed: null,
        },
      },
      // Cut-boundary event on entry "b" at exact t = 1.0 (excluded on "before", included on "after").
      {
        get id(): string { ++visibleIdReads; return "shared"; },
        entryId: "b", shotId: "same", shotSecond: 0, filmSecond: 0, productionSecond: 1, frame: 24,
      },
      // N future events strictly past the cut at t = 1.
      ...Array.from({ length: count }, (_, i): IAutoMovieCompilerFilm.IEvent => ({
        id: `future-${i}`,
        entryId: "b",
        shotId: "same",
        shotSecond: 0.1 + i * 0.05,
        filmSecond: 0.1 + i * 0.05,
        get productionSecond(): number {
          ++futureSecondReads;
          return 1.1 + i * 0.05;
        },
        frame: 26 + i,
      })),
    ];

    const authored = [{ id: "shared" }, { id: "absent" }, { id: "step@begin" }];
    const makeBinding = (): IBinding => ({
      selection: { target: "shot", id: "same" },
      scene: { target: "scene", id: "sc" },
      sceneName: null,
      staging: { selection: { target: "staging", id: "st" } },
      before: [],
      environment: null,
      models: [],
      shot: { id: "same", events: authored },
      range: src,
    }) as unknown as IBinding;

    const motion = postMotion({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 });
    const fakeShot = {
      staged: { motion },
      read: () => ({ success: true, value: { shotId: "same" } }),
    };
    const reader = new ProductionReader(
      { sequence: seq, edit: laid.value, bindings: new Map([["a", makeBinding()], ["b", makeBinding()]]) },
      new Map([["a", fakeShot as never], ["b", fakeShot as never]]),
      events,
    );

    const before = takePrefix(reader, { entry: 0, sequence: "s", shot: "same", side: "before", sourceSeconds: 1, outputSeconds: 1 }) as {
      entries: { entry: string; events?: { id: string }[] }[];
      events: { id: string }[];
    };
    assert.ok(before !== null);
    // Binary search touches O(log N) future events instead of scanning all N.
    assert.ok(futureSecondReads <= Math.ceil(Math.log2(count + 3)) + 1, `futureReads=${futureSecondReads} for count=${count}`);
    assert.deepEqual(before.entries.map((e) => [e.entry, e.events?.map((ev) => ev.id)]), [["a", ["shared"]]]);
    assert.deepEqual(before.events.map((e) => e.id), ["shared", "step@begin"]);

    // Cut side "after" includes entry "b" and its boundary event at t = 1 while still skipping future events.
    futureSecondReads = 0;
    const after = takePrefix(reader, { entry: 1, sequence: "s", shot: "same", side: "after", sourceSeconds: 0, outputSeconds: 1 }) as {
      entries: { entry: string; events?: { id: string }[] }[];
      events: { id: string }[];
    };
    assert.ok(after !== null);
    assert.ok(futureSecondReads <= Math.ceil(Math.log2(count + 3)) + 1, `after futureReads=${futureSecondReads}`);
    assert.deepEqual(after.entries.map((e) => [e.entry, e.events?.map((ev) => ev.id)]), [
      ["a", ["shared"]],
      ["b", ["shared"]],
    ]);
    assert.deepEqual(after.events.map((e) => e.id), ["shared", "step@begin", "shared"]);
    assert.ok(visibleIdReads >= 4 && visibleIdReads <= 12, `visibleIdReads=${visibleIdReads}`);
  }
});
