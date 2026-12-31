import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type {
  IAutoMovieCompilerDependency,
  IAutoMovieCompilerFilm,
  IAutoMovieFontSource,
  IAutoMovieSequence,
  IAutoMovieShot,
  IAutoMovieSurfaceGraphicTrack,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IBoundEdit } from "../binding/IBoundEdit";
import { layoutEdit } from "../edit-clock/layoutEdit";
import { scheduleEdit } from "../edit-clock/scheduleEdit";
import type { IShotReader } from "./IShotReader";
import { ProductionReader } from "./ProductionReader";
import { prepareFrameDependencies } from "./prepareFrameDependencies";
import type { resolveShotScreenLayers } from "./resolveShotScreenLayers";

function makeShotBinding(props: {
  readonly id: string;
  readonly duration: number;
  readonly surfaceGraphics?: readonly IAutoMovieSurfaceGraphicTrack[];
  readonly fonts?: readonly IAutoMovieFontSource[];
  readonly events?: IAutoMovieShot["events"];
}): IBinding {
  const shot: IAutoMovieShot = {
    type: "shot",
    id: props.id,
    name: props.id,
    scene: { type: "reference", target: "scene", id: "sc" },
    source: {
      start: { type: "second", seconds: 0 },
      end: { type: "second", seconds: props.duration },
    },
    subjects: [],
    ...(props.events ? { events: props.events } : {}),
    ...(props.surfaceGraphics ? { surfaceGraphics: props.surfaceGraphics } : {}),
    ...(props.fonts ? { fonts: props.fonts } : {}),
    placement: {
      type: "fixed",
      frame: {
        position: { x: 0, y: 1, z: 5 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
    solve: { type: "track" },
    lens: {
      focalLength: 35,
      sensorWidth: 36,
      sensorHeight: 24,
      shiftX: 0,
      shiftY: 0,
      near: 0.1,
      far: 100,
    },
    focus: { type: "distance", metres: 5 },
    exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
    clearance: { type: "refuse", radius: 0.2 },
    lightSet: null,
  };
  return {
    shot,
    selection: { target: "shot", id: props.id },
    scene: { target: "scene", id: "sc" },
    staging: null,
    environment: null,
    models: new Map(),
    range: {
      start: { n: 0n, d: 1n },
      end: { n: BigInt(props.duration), d: 1n },
      events: [],
      markers: [],
    },
  } as unknown as IBinding;
}

function makeReader(
  binding: IBinding,
  carriedImageIds?: ReadonlyMap<string, ReadonlySet<string>>,
  screenTargets?: IShotReader["screenTargets"],
): IShotReader {
  return {
    binding,
    ...(screenTargets && { screenTargets }),
    staged: {} as IShotReader["staged"],
    inputs: {} as IShotReader["inputs"],
    stage: null,
    pushes: [],
    pushAt: () => undefined,
    contacts: new Map(),
    ...(carriedImageIds !== undefined ? { carriedImageIds } : {}),
    read: () => ({ success: false, value: null, errors: [] }),
    camera: () => ({ success: false, value: null, errors: [] }),
  };
}

/** Every shot that a practical screen can show, by its first bound occurrence. */
function listTargets(
  bindings: ReadonlyMap<string, IBinding>,
): NonNullable<IShotReader["screenTargets"]> {
  const targets = new Map<string, resolveShotScreenLayers.IShotDeclaration>();
  for (const [entryId, { shot, range }] of bindings)
    if (!targets.has(shot.id))
      targets.set(shot.id, { entryId, duration: Number(range.end.n), layers: [] });
  return targets;
}

function buildBound(props: {
  readonly entries: readonly (
    | { readonly type: "play"; readonly id: string; readonly shot: IBinding }
    | { readonly type: "gap"; readonly id: string; readonly frames: number }
  )[];
  readonly sequenceDep?: IAutoMovieCompilerDependency;
}): IBoundEdit {
  const bindings = new Map<string, IBinding>();
  const ranges = new Map<string, IBinding["range"] | null>();
  const seqEntries: IAutoMovieSequence["entries"][number][] = props.entries.map((entry) => {
    if (entry.type === "gap") {
      return {
        type: "gap" as const,
        id: entry.id,
        frames: entry.frames,
        filler: { r: 0, g: 0, b: 0, a: 1, hex: null },
      };
    }
    bindings.set(entry.id, entry.shot);
    ranges.set(entry.id, entry.shot.range);
    return {
      type: "play" as const,
      id: entry.id,
      shot: {
        type: "reference" as const,
        target: "shot" as const,
        id: entry.shot.shot.id,
      },
      trim: null,
      playbackRate: 1,
      transition: null,
    };
  });
  const sequence: IAutoMovieSequence = {
    type: "sequence",
    id: "seq",
    name: "Sequence",
    rate: { numerator: 24, denominator: 1 },
    entries: seqEntries,
  };
  const laid = layoutEdit(sequence, ranges, new Map());
  assert.ok(laid.success && laid.value !== null);
  return {
    sequence,
    edit: laid.value,
    bindings,
    ...(props.sequenceDep !== undefined
      ? { sequenceDependency: props.sequenceDep }
      : {}),
  };
}

describe("prepareFrameDependencies (#8001)", (): void => {
  test.each([8, 16])("reads a chain of %i nested shots once and confines edits to consumers", (count) => {
    const dep = { complete: true, digest: "sha256:" + "a".repeat(64) };
    let reads = 0;
    let loop = false;
    const entries = Array.from({ length: count + 1 }, (_, i) => {
      const id = String(i);
      const target = i === count - 1 ? "0" : String(i + 1);
      const b = makeShotBinding({ id, duration: 1,
        fonts: i === count - 1 ? [{ kind: "asset", id: "face", asset: "last.ttf" }] : [],
        surfaceGraphics: [{
          node: "screen", surface: "front", keys: [{ time: 0, graphic: {
            emission: { kind: "emissive", luminance: 100 },
            background: { r: 0, g: 0, b: 0, a: null, hex: null },
            layers: [{ kind: "shot", shot: target, trimStart: 0, afterEnd: "hold",
              pixels: 32, x: 0, y: 0, width: 1, height: 1 }],
          } }],
        }],
      });
      return { type: "play" as const, id, shot: { ...b, shot: { ...b.shot,
        get surfaceGraphics() {
          ++reads;
          return i === count || (i === count - 1 && !loop) ? [] : b.shot.surfaceGraphics!;
        },
      } } };
    });
    const bound = buildBound({ entries, sequenceDep: dep });
    const schedule = scheduleEdit(bound.edit);
    assert.ok(schedule.success);
    const targets = listTargets(bound.bindings);
    const plays = new Map([...bound.bindings].map(([id, b]) => [id, makeReader(b, undefined, targets)] as const));
    const deps = new Map([...plays.keys()].map((id) => [id, [dep]] as const));
    const collect = () => {
      reads = 0;
      return prepareFrameDependencies({ bound, schedule: schedule.value, plays, playDependencies: deps, events: [] });
    };
    const initial = collect();
    assert.equal(initial.length, count + 1);
    for (const span of initial.slice(0, count)) {
      assert.ok(span.complete);
      assert.deepEqual(span.files, ["last.ttf"]);
    }
    assert.equal(reads, count + 1);
    const last = String(count - 1);
    deps.set(last, [{ ...dep, digest: "sha256:" + "b".repeat(64) }]);
    const changed = collect();
    assert.deepEqual(changed[count], initial[count]);
    for (let i = 0; i < count; ++i) {
      assert.ok(changed[i]!.complete);
      assert.notEqual(changed[i]!.identity, initial[i]!.identity);
    }
    deps.delete(last);
    const missing = collect();
    assert.deepEqual(missing[count], initial[count]);
    assert.ok(missing.slice(0, count).every((row) => !row.complete && row.identity === null && !row.files.length));
    deps.set(last, [dep]);
    assert.deepEqual(collect(), initial);
    loop = true;
    assert.deepEqual(collect(), missing);
    loop = false;
    assert.deepEqual(collect(), initial);
  });

  test("a changed record of a file changes only the spans that use the file", (): void => {
    const dep = { complete: true, digest: "sha256:" + "a".repeat(64) };
    const shots = ["fonts/hud.ttf", "fonts/sign.ttf", null].map((asset, at) => makeShotBinding({
      id: `shot${at}`, duration: 1, fonts: asset === null ? [] : [{ kind: "asset", id: "face", asset }],
    }));
    const bound = buildBound({
      entries: shots.map((shot, at) => ({ type: "play" as const, id: `p${at}`, shot })),
      sequenceDep: dep,
    });
    const schedule = scheduleEdit(bound.edit);
    assert.ok(schedule.success);
    const plays = new Map([...bound.bindings].map(([id, b]) => [id, makeReader(b)] as const));
    const playDependencies = new Map([...plays.keys()].map((id) => [id, [dep]] as const));
    const collect = (records?: readonly (readonly [path: string, digit: string])[]) => {
      const spans = prepareFrameDependencies({
        bound: records === undefined ? bound : { ...bound, sequence: { ...bound.sequence, ledger: {
          production: "film",
          assets: records.map(([path, digit]) => ({ path, digest: "sha256:" + digit.repeat(64), uses: [] })),
        } } },
        schedule: schedule.value, plays, playDependencies, events: [],
      });
      assert.ok(spans.length === 3 && spans.every((span) => span.complete));
      return spans.map((span) => span.identity);
    };
    const hud = ["fonts/hud.ttf", "1"] as const;
    const sign = ["fonts/sign.ttf", "2"] as const;
    const initial = collect([hud, sign]);
    const edited = collect([["fonts/hud.ttf", "3"], sign]);
    assert.notEqual(edited[0], initial[0]);
    assert.deepEqual(edited.slice(1), initial.slice(1));
    // Neither an unused record nor an earlier one of the same path is read into a picture.
    assert.deepEqual(collect([["fonts/hud.ttf", "3"], ["fonts/unused.ttf", "4"], hud, sign]), initial);
    // Files without a record keep the identity of a sequence without records.
    assert.deepEqual(collect([]), collect());
    assert.notEqual(collect()[0], initial[0]);
    assert.equal(collect()[2], initial[2]);
    assert.deepEqual(collect([hud, sign]), initial);
  });

  test("keeps literal overlay tuples distinct across the scheduled frame boundary", (): void => {
    const dep = { complete: true, digest: "sha256:" + "a".repeat(64) };
    const base = makeShotBinding({ id: "base", duration: 2 });
    const bound = buildBound({ entries: [{ type: "play", id: "base", shot: base }], sequenceDep: dep });
    const bindings = new Map(bound.bindings);
    const deps = new Map<string, IAutoMovieCompilerDependency[]>([["base", [dep]]]);
    const layers = [["a\0b", "a"], ["c", "b\0c"]].map((ids, index) => ({
      id: String(index),
      clips: ids.map((id, start) => {
        const name = String(index * 2 + start);
        bindings.set(id, makeShotBinding({ id, duration: 1, fonts: [
          { kind: "asset", id: "face", asset: name + ".ttf" },
        ] }));
        deps.set(id, [{ complete: true, digest: "sha256:" + name.repeat(64) }]);
        return { id, start, shot: { type: "reference", target: "shot", id } as const,
          playbackRate: 1, trim: null, weights: [{ at: 0, weight: 0.25 }] };
      }),
    }));
    const sequence = { ...bound.sequence, rate: { numerator: 1, denominator: 1 }, layers };
    const ranges = new Map([...bindings].map(([id, binding]) => [id, binding.range] as const));
    const laid = layoutEdit(sequence, ranges);
    assert.ok(laid.success);
    const scheduled = scheduleEdit(laid.value);
    assert.ok(scheduled.success);
    assert.deepEqual(scheduled.value.frames.map((frame) => frame.entries),
      [["base", "a\0b", "c"], ["base", "a", "b\0c"]]);
    const collect = () => prepareFrameDependencies({
      bound: { ...bound, sequence, bindings, edit: laid.value }, schedule: scheduled.value,
      plays: new Map([...bindings].map(([id, binding]) => [id, makeReader(binding)] as const)),
      playDependencies: deps, events: [],
    });
    const spans = collect();
    assert.deepEqual(spans.map((span) => [span.startFrame, span.endFrame, span.files]), [
      [0, 1, ["0.ttf", "2.ttf"]], [1, 2, ["1.ttf", "3.ttf"]],
    ]);
    deps.delete("a");
    const missing = collect();
    assert.deepEqual(missing[0], spans[0]);
    assert.deepEqual(missing[1], { startFrame: 1, endFrame: 2, complete: false, identity: null, files: [] });
  });

  for (const mode of ["literal", "missing dependency", "failed first", "missing first span", "clock"] as const)
    test(`selects one nested occurrence for files and timing with ${mode}`, (): void => {
      const dep = { complete: true, digest: "sha256:" + "a".repeat(64) };
      const target = mode === "literal" ? " corridor " : "corridor";
      const source = makeShotBinding({ id: "source", duration: 1, surfaceGraphics: [{
        node: "screen", surface: "front", keys: [{ time: 0, graphic: {
          emission: { kind: "emissive", luminance: 100 },
          background: { r: 0, g: 0, b: 0, a: null, hex: null },
          layers: [{ kind: "shot", shot: target, trimStart: 0, afterEnd: "hold",
            pixels: 32, x: 0, y: 0, width: 1, height: 1 }],
        } }],
      }] });
      const first = makeShotBinding({ id: target, duration: 2,
        fonts: [{ kind: "asset", id: "face", asset: "selected.ttf" }] });
      const other = makeShotBinding({ id: mode === "literal" ? "corridor" : target, duration: 2,
        fonts: [{ kind: "asset", id: "face", asset: "other.ttf" }] });
      const bound = buildBound({ entries: [
        { type: "play", id: "show", shot: source }, { type: "play", id: "first", shot: first },
        { type: "play", id: "other", shot: other },
      ], sequenceDep: dep });
      const targets = listTargets(bound.bindings);
      const plays = new Map([...bound.bindings].map(([id, b]) => [id, makeReader(b, undefined, targets)] as const));
      const deps = new Map([...plays.keys()].map((id) => [id, [dep]] as const));
      if (mode === "missing dependency") deps.delete("first");
      if (mode === "failed first") plays.delete("first");
      function collect(start: number) {
        const sequence = { ...bound.sequence, entries: bound.sequence.entries.map((e) =>
          e.id === "first" ? { ...e, trim: { type: "seconds" as const, start, duration: 1 } } : e) };
        const laid = layoutEdit(sequence, new Map([...bound.bindings].map(([id, b]) => [id, b.range] as const)));
        assert.ok(laid.success);
        const schedule = scheduleEdit(laid.value);
        assert.ok(schedule.success);
        const edit = mode === "missing first span"
          ? { ...laid.value, spans: laid.value.spans.filter((span) => span.entry.entryId !== "first") }
          : laid.value;
        return prepareFrameDependencies({ bound: { ...bound, sequence, edit },
          schedule: schedule.value, plays, playDependencies: deps, events: [] })[0]!;
      }
      const consumer = collect(0);
      if (mode === "literal") assert.deepEqual(consumer.files, ["selected.ttf"]);
      else if (mode === "clock") {
        assert.ok(consumer.complete);
        const outside = collect(1);
        assert.notEqual(outside.identity, consumer.identity);
        assert.equal(outside.complete, false);
        assert.deepEqual(collect(0), consumer);
      } else assert.equal(consumer.identity, null);
    });

  test("keeps repeated incoming edges and shifts only the affected fractional overlay frames", () => {
    const dep = { complete: true, digest: "sha256:" + "a".repeat(64) };
    const layer = { kind: "shot", shot: "target", trimStart: 0, afterEnd: "hold",
      pixels: 32, x: 0, y: 0, width: 1, height: 1 } as const;
    let visits = 0;
    const target = makeShotBinding({ id: "target", duration: 1 });
    const child = { ...target, shot: { ...target.shot, get fonts() {
      ++visits;
      return [{ kind: "asset", id: "font", asset: "screen.ttf" } as const];
    } } };
    const bound = buildBound({ entries: [{ type: "play", id: "base", shot: child }], sequenceDep: dep });
    function collect(start: number, repeated: boolean) {
      const consumer = makeShotBinding({ id: "consumer", duration: 1, surfaceGraphics: [{
        node: "screen", surface: "front", keys: [{ time: 0, graphic: {
          emission: { kind: "emissive", luminance: 100 },
          background: { r: 0, g: 0, b: 0, a: null, hex: null },
          layers: repeated ? [layer, { ...layer, x: 0.5 }] : [layer],
        } }],
      }] });
      const sequence = { ...bound.sequence, rate: { numerator: 24000, denominator: 1001 },
        layers: [{ id: "upper", clips: [{ id: "overlay", start, playbackRate: 1,
          trim: { type: "seconds", start: 0, duration: 0.25 } as const,
          shot: { type: "reference", target: "shot", id: "consumer" } as const,
          weights: [{ at: 0, weight: 0.25 }] }] }] };
      const bindings = new Map(bound.bindings).set("overlay", consumer);
      const laid = layoutEdit(sequence, new Map([...bindings].map(([id, b]) => [id, b.range] as const)));
      assert.ok(laid.success);
      const schedule = scheduleEdit(laid.value);
      assert.ok(schedule.success);
      const targets = listTargets(bindings);
      visits = 0;
      const spans = prepareFrameDependencies({ bound: { ...bound, sequence, edit: laid.value, bindings },
        schedule: schedule.value, events: [],
        plays: new Map([...bindings].map(([id, b]) => [id, makeReader(b, undefined, targets)] as const)),
        playDependencies: new Map([["overlay", [dep]], ["base", [dep]]]),
      });
      assert.equal(visits, 1);
      assert.ok(spans.every((span) => span.complete));
      return spans;
    }
    const edge = 5 * 1001 / 24000;
    const initial = collect(edge, true);
    const removed = collect(edge, false);
    assert.deepEqual(initial.map((span) => [span.startFrame, span.endFrame]), [[0, 5], [5, 11], [11, 24]]);
    assert.deepEqual(removed[0], initial[0]);
    assert.notEqual(removed[1]!.identity, initial[1]!.identity);
    assert.deepEqual(removed[2], initial[2]);
    assert.deepEqual(collect(6 * 1001 / 24000, true).map((span) => [span.startFrame, span.endFrame]),
      [[0, 6], [6, 12], [12, 24]]);
    assert.deepEqual(collect(edge, true), initial);
  });

  test("tiles frames contiguously, selectively invalidates only changed spans, propagates screen-shot targets, collects safe relative files and fails closed on unknowns", (): void => {
    const seqDep: IAutoMovieCompilerDependency = {
      complete: true,
      digest: "sha256:" + "a".repeat(64),
    };
    const b1 = makeShotBinding({
      id: "guard-room",
      duration: 1,
      fonts: [
        { kind: "asset", id: "hud", asset: "fonts/hud.ttf" },
        {
          kind: "embedded",
          id: "builtin",
          data: "AQID",
          digest: "sha256:" + "0".repeat(64),
          origin: "test#font",
        },
      ],
      events: [
        {
          id: "door-click",
          at: { type: "second", seconds: 0.25 },
          kind: "arrival",
          subjects: ["hero"],
          sound: {
            source: { type: "recording", asset: "audio/click.wav" },
          },
        },
      ],
      surfaceGraphics: [
        {
          node: "booth",
          surface: "screen",
          keys: [
            {
              time: 0,
              graphic: {
                emission: { kind: "emissive", luminance: 100 },
                background: { r: 0, g: 0, b: 0, a: null, hex: null },
                layers: [
                  {
                    kind: "footage",
                    x: 0,
                    y: 0,
                    width: 0.5,
                    height: 1,
                    source: { type: "decoded", asset: "clips/corridor.ppm" },
                    fps: 24,
                    trimStart: 0,
                    afterEnd: "hold",
                  },
                  {
                    kind: "image",
                    x: 0.5,
                    y: 0,
                    width: 0.5,
                    height: 0.5,
                    asset: "embedded-logo",
                    fit: "contain",
                  },
                  {
                    kind: "image",
                    x: 0.5,
                    y: 0.5,
                    width: 0.5,
                    height: 0.5,
                    asset: "overlays/badge.png",
                    fit: "contain",
                  },
                  {
                    kind: "shot",
                    x: 0,
                    y: 0,
                    width: 0.2,
                    height: 0.2,
                    shot: "corridor",
                    trimStart: 0,
                    afterEnd: "hold",
                    pixels: 32,
                  },
                ],
              },
            },
          ],
        },
      ],
    });
    const b2 = makeShotBinding({
      id: "corridor",
      duration: 1,
      surfaceGraphics: [
        {
          node: "sign",
          surface: "face",
          keys: [
            {
              time: 0,
              graphic: {
                emission: { kind: "emissive", luminance: 100 },
                background: { r: 0, g: 0, b: 0, a: null, hex: null },
                layers: [
                  {
                    kind: "footage",
                    x: 0,
                    y: 0,
                    width: 1,
                    height: 1,
                    source: {
                      type: "sequence",
                      frames: ["seq/b.ppm", "seq/a.ppm"],
                    },
                    fps: 24,
                    trimStart: 0,
                    afterEnd: "hold",
                  },
                ],
              },
            },
          ],
        },
      ],
    });
    const b3 = makeShotBinding({ id: "rooftop", duration: 1 });

    const bound = buildBound({
      entries: [
        { type: "play", id: "p1", shot: b1 },
        { type: "play", id: "p2", shot: b2 },
        { type: "play", id: "p3", shot: b3 },
        { type: "gap", id: "g1", frames: 12 },
      ],
      sequenceDep: seqDep,
    });
    const plays = new Map<string, IShotReader>([
      [
        "p1",
        makeReader(
          b1,
          new Map([["booth", new Set(["embedded-logo"])]]),
          listTargets(bound.bindings),
        ),
      ],
      ["p2", makeReader(b2)],
      ["p3", makeReader(b3)],
    ]);
    const dep1: IAutoMovieCompilerDependency = {
      complete: true,
      digest: "sha256:" + "1".repeat(64),
    };
    const dep2a: IAutoMovieCompilerDependency = {
      complete: true,
      digest: "sha256:" + "2".repeat(64),
    };
    const dep2b: IAutoMovieCompilerDependency = {
      complete: true,
      digest: "sha256:" + "9".repeat(64),
    };
    const dep3a: IAutoMovieCompilerDependency = {
      complete: true,
      digest: "sha256:" + "3".repeat(64),
    };
    const dep3b: IAutoMovieCompilerDependency = {
      complete: true,
      digest: "sha256:" + "8".repeat(64),
    };

    const prodA = new ProductionReader(
      bound,
      plays,
      [],
      [],
      [],
      { errors: [], warnings: [] },
      undefined,
      new Map([
        ["p1", [dep1]],
        ["p2", [dep2a]],
        ["p3", [dep3a]],
      ]),
    );
    const schedA = prodA.scheduleSnapshot();
    assert.ok(schedA.success && schedA.value !== null);
    // Repeated scheduleSnapshot() reuses the cached object without recomputing.
    assert.equal(prodA.scheduleSnapshot(), schedA);
    const depsA: readonly IAutoMovieCompilerFilm.IFrameDependency[] =
      schedA.value.frameDependencies!;
    assert.equal(depsA.length, 4);
    assert.deepEqual(
      depsA.map((d) => [d.startFrame, d.endFrame, d.complete]),
      [
        [0, 24, true],
        [24, 48, true],
        [48, 72, true],
        [72, 84, true],
      ],
    );
    for (const span of depsA) {
      assert.match(span.identity ?? "", /^sha256:[0-9a-f]{64}$/u);
    }
    // p1 includes its own external files PLUS transitive screen-shot target p2's files,
    // excluding model-carried "embedded-logo" and embedded font bytes.
    assert.deepEqual(depsA[0]!.files, [
      "audio/click.wav",
      "clips/corridor.ppm",
      "fonts/hud.ttf",
      "overlays/badge.png",
      "seq/a.ppm",
      "seq/b.ppm",
    ]);
    assert.deepEqual(depsA[1]!.files, ["seq/a.ppm", "seq/b.ppm"]);
    assert.deepEqual(depsA[2]!.files, []);
    assert.deepEqual(depsA[3]!.files, []);

    // 1. Selective invalidation: edit independent play p3 -> ONLY p3's span changes; p1, p2, gap stay identical!
    const prodEditP3 = new ProductionReader(
      bound,
      plays,
      [],
      [],
      [],
      { errors: [], warnings: [] },
      undefined,
      new Map([
        ["p1", [dep1]],
        ["p2", [dep2a]],
        ["p3", [dep3b]],
      ]),
    );
    const depsEditP3 = prodEditP3.scheduleSnapshot().value!.frameDependencies!;
    assert.equal(depsEditP3[0]!.identity, depsA[0]!.identity);
    assert.equal(depsEditP3[1]!.identity, depsA[1]!.identity);
    assert.notEqual(depsEditP3[2]!.identity, depsA[2]!.identity);
    assert.equal(depsEditP3[3]!.identity, depsA[3]!.identity);

    // 2. Transitive screen-in-screen invalidation: edit p2 ("corridor") -> BOTH p1 (screen consumer) AND p2 change, while p3 stays identical!
    const prodEditP2 = new ProductionReader(
      bound,
      plays,
      [],
      [],
      [],
      { errors: [], warnings: [] },
      undefined,
      new Map([
        ["p1", [dep1]],
        ["p2", [dep2b]],
        ["p3", [dep3a]],
      ]),
    );
    const depsEditP2 = prodEditP2.scheduleSnapshot().value!.frameDependencies!;
    assert.notEqual(depsEditP2[0]!.identity, depsA[0]!.identity);
    assert.notEqual(depsEditP2[1]!.identity, depsA[1]!.identity);
    assert.equal(depsEditP2[2]!.identity, depsA[2]!.identity);

    // 3. Fail-closed on incomplete Compiler dependency on p2: p1 (transitively referencing p2) AND p2 become incomplete, while p3 & gap stay complete!
    const prodIncomplete = new ProductionReader(
      bound,
      plays,
      [],
      [],
      [],
      { errors: [], warnings: [] },
      undefined,
      new Map([
        ["p1", [dep1]],
        ["p2", [{ complete: false, digest: null }]],
        ["p3", [dep3a]],
      ]),
    );
    const depsIncomplete = prodIncomplete.scheduleSnapshot().value!.frameDependencies!;
    assert.deepEqual(depsIncomplete[0], {
      startFrame: 0,
      endFrame: 24,
      complete: false,
      identity: null,
      files: [],
    });
    assert.deepEqual(depsIncomplete[1], {
      startFrame: 24,
      endFrame: 48,
      complete: false,
      identity: null,
      files: [],
    });
    assert.equal(depsIncomplete[2]!.complete, true);
    assert.equal(depsIncomplete[2]!.identity, depsA[2]!.identity);

    // 4. Fail-closed on unsafe/escaping external asset path (`../escape.ppm`)!
    const badShot = makeShotBinding({
      id: "unsafe",
      duration: 1,
      fonts: [{ kind: "asset", id: "bad", asset: "../escape.ttf" }],
    });
    const badBound = buildBound({
      entries: [{ type: "play", id: "pbad", shot: badShot }],
      sequenceDep: seqDep,
    });
    const badSched = scheduleEdit(badBound.edit);
    assert.ok(badSched.success && badSched.value !== null);
    const badDeps = prepareFrameDependencies({
      bound: badBound,
      schedule: badSched.value,
      plays: new Map([["pbad", makeReader(badShot)]]),
      events: [],
      playDependencies: new Map([["pbad", [dep1]]]),
    });
    assert.deepEqual(badDeps, [
      { startFrame: 0, endFrame: 24, complete: false, identity: null, files: [] },
    ]);
  });
});
