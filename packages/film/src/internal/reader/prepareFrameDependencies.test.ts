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
): IShotReader {
  return {
    binding,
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
