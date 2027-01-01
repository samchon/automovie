import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironment,
  IAutoMovieFilmView,
  IAutoMovieSequence,
  IAutoMovieStagedMotion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieFilmOperations } from "../../index";

import type { IBinding } from "../binding/IBinding";
import { picturePoint } from "../camera/picturePoint";
import { inspectSample } from "../inspection/inspectSample";
import { pairMotion } from "../test/staged/pairMotion";
import { prepareTestScene } from "../test/staged/prepareTestScene";
import type { filmQueries } from "../binding/filmQueries";
import { sequenceOperations } from "../binding/sequenceOperations";
import { exposure } from "../camera/exposure";
import { placeCamera } from "../camera/placeCamera";
import { projection } from "../camera/projection";
import { pushPosition } from "../camera/pushPosition";
import { filmFinding } from "../diagnostics/filmFinding";
import { exactSeconds } from "../edit-clock/exactSeconds";
import { layoutEdit } from "../edit-clock/layoutEdit";
import { prepareStages } from "../staged/prepareStages";
import { statelessFilm } from "../transport/statelessFilm";
import { postMotion } from "../test/staged/postMotion";
import type { IShotReader } from "./IShotReader";
import { ProductionReader } from "./ProductionReader";
import { gridSamples } from "./gridSamples";
import { prepareProduction } from "./prepareProduction";
import { readBatch } from "./readBatch";

test("batch reads evaluate each instant once and own duplicate buffers and findings", (): void => {
  const calls: number[] = [];
  const samples = readBatch([1, -1, 1, -1, 0, -0], (second: number) => {
    calls.push(second);
    return { pixels: new Uint8Array([Math.max(0, second)]), errors: second < 0 ? [second] : [] };
  });
  assert.deepEqual(calls, [1, -1, 0, -0]);
  samples[0]!.pixels[0] = 8;
  samples[1]!.errors.length = 0;
  assert.equal(samples[2]!.pixels[0], 1);
  assert.deepEqual(samples[3]!.errors, [-1]);
});

test("casts from the safe point and never publishes a blocked start", (): void => {
  const from = { x: 0, y: 0, z: 0 };
  const to = { x: 10, y: 0, z: 0 };
  assert.deepEqual(pushPosition(from, to, { type: "hit", obstacle: "wall", safeFraction: 0.2, unsafeFraction: 0.25 }),
    { x: 2, y: 0, z: 0 });
  assert.equal(pushPosition(from, from, { type: "initial-overlap", obstacle: "wall" }), null);
  assert.deepEqual(pushPosition(from, from, { type: "clear" }), from);
});

test("a gap needs no camera and only a closing left limit exists", (): void => {
  const sequence: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence> = {
    id: "film", name: null, type: "sequence", rate: { numerator: 24, denominator: 1 },
    entries: [{ type: "gap", id: "g", frames: 24, filler: { r: 0, g: 0, b: 0, a: 1, hex: null } }],
  };
  const result: ReturnType<typeof layoutEdit> = layoutEdit(sequence, new Map());
  assert.ok(result.success);
  const reader: ProductionReader = new ProductionReader({ edit: result.value, sequence, bindings: new Map() }, new Map(), []);
  assert.equal(reader.staging("g").success, false);
  assert.equal(reader.staging("missing").success, false);
  assert.equal(reader.frame(23).value?.picture.type, "gap");
  assert.equal(reader.frame(24).success, false);
  assert.equal(reader.present(1, "left").success, true);
  assert.equal(reader.present(0, "left").success, false);
  const mix: ReturnType<typeof reader.sound> = reader.sound();
  assert.deepEqual(mix, { success: true, value: { events: [] } });
  assert.notEqual(reader.sound().value, mix.value);
  assert.deepEqual(reader.batch([1, 0, 0.5, 0]), [reader.read(1), reader.read(0), reader.read(0.5), reader.read(0)]);
});

test("a play whose shot cannot be drawn leaves its time and its part of a blend black", (): void => {
  const play = { type: "play", id: "a", shot: { type: "reference", target: "shot", id: "s" }, trim: { type: "seconds", start: 1, duration: 1 },
    playbackRate: 1, transition: { kind: "crossDissolve", inOffset: 0.25, outOffset: 0.25 } } as const;
  const sequence: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence> = {
    id: "film", name: null, type: "sequence", rate: { numerator: 24, denominator: 1 }, entries: [play, { ...play, id: "b", transition: null }],
  };
  const source = { start: exactSeconds(0), end: exactSeconds(3), events: [] };
  const edit: ReturnType<typeof layoutEdit> = layoutEdit(sequence, new Map([["a", source], ["b", source]]));
  assert.ok(edit.success);
  const drawn = { read: () => ({ success: true, value: { shotId: "s" } }) } as unknown as IShotReader;
  const reader: ProductionReader = new ProductionReader({ edit: edit.value, sequence, bindings: new Map() }, new Map([["a", drawn]]), []);
  const black = { type: "gap", entryId: "b", filler: { r: 0, g: 0, b: 0, a: 1, hex: null } };
  // Half way through the dissolve the drawn play has half of the picture.
  assert.deepEqual([1, 1.5].map((second) => reader.plan(second).value), [
    { productionSecond: 1, live: "b", shown: "a", picture: { type: "stack", layers: [
      { layer: { type: "play", entryId: "a", view: { shotId: "s", shotSecond: 2 } }, weight: 0.5 },
    ] } },
    { productionSecond: 1.5, live: "b", shown: null, picture: black },
  ]);
  const layer: ReturnType<typeof reader.layer> = reader.layer("b", 1.5);
  assert.ok(!layer.success);
  assert.deepEqual(layer.errors.map(({ segments }) => segments), [["entryId"]]);
});

test("a layer's staging reads only the named bodies, by their numbers", (): void => {
  const sequence: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence> = {
    id: "film", name: null, type: "sequence", rate: { numerator: 24, denominator: 1 },
    entries: [{ type: "play", id: "a", shot: { type: "reference", target: "shot", id: "s" }, trim: { type: "seconds", start: 1, duration: 1 },
      playbackRate: 1, transition: null }],
  };
  const edit: ReturnType<typeof layoutEdit> =
    layoutEdit(sequence, new Map([["a", { start: exactSeconds(0), end: exactSeconds(3), events: [] }]]));
  assert.ok(edit.success);
  const asked: unknown[][] = [];
  const motion = { interval: { start: 0, end: 3 }, bodies: [{ id: "post" }, { id: "cart" }, { id: "gate" }] };
  const played = {
    staged: { motion, read: (second: number, side?: string, rates?: boolean, bodies?: ReadonlySet<number>) => {
      asked.push([second, side, rates, bodies === undefined ? undefined : [...bodies]]);
      return { second };
    } },
  } as unknown as IShotReader;
  const reader: ProductionReader = new ProductionReader({ edit: edit.value, sequence, bindings: new Map() }, new Map([["a", played]]), []);
  // A name of no body and a repeated name add no number.
  assert.ok(reader.layerStaged("a", 0.5, ["gate", "ghost", "cart", "gate"]).success);
  assert.ok(reader.layerStaged("a", 0.5, []).success);
  assert.ok(reader.layerStaged("a", 0.5, ["post"]).success);
  assert.deepEqual(asked, [
    [1.5, undefined, false, [2, 1]],
    [1.5, undefined, false, []],
    [1.5, undefined, false, [0]],
  ]);
});

test("the bodies of a layer are read without its camera, light and surfaces", (): void => {
  const sequence: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence> = {
    id: "film", name: null, type: "sequence", rate: { numerator: 24, denominator: 1 },
    entries: [{ type: "play", id: "a", shot: { type: "reference", target: "shot", id: "s" }, trim: { type: "seconds", start: 1, duration: 1 },
      playbackRate: 1, transition: null }],
  };
  const edit: ReturnType<typeof layoutEdit> =
    layoutEdit(sequence, new Map([["a", { start: exactSeconds(0), end: exactSeconds(3), events: [] }]]));
  assert.ok(edit.success);
  const asked: (readonly [string, number, string | undefined])[] = [];
  const motion = { interval: { start: 0, end: 1.75 } };
  const played = {
    read: (second: number, side?: string) => {
      asked.push(["picture", second, side]);
      return { success: true, value: { shotSecond: second, staged: { motion, sample: { second } } } };
    },
    staged: { motion, read: (second: number, side?: string) => {
      asked.push(["bodies", second, side]);
      return { second };
    } },
  } as unknown as IShotReader;
  const reader: ProductionReader = new ProductionReader({ edit: edit.value, sequence, bindings: new Map() }, new Map([["a", played]]), []);
  assert.deepEqual(reader.layerStaged("a", 0.5), { success: true, value: { motion, sample: { second: 1.5 } } });
  assert.deepEqual(reader.layerStaged("a", -1), { success: true, value: { motion, sample: { second: 1 } } });
  assert.deepEqual(asked, [["bodies", 1.5, undefined], ["bodies", 1, "right"]]);
  // The staging ends before the play, and no other entry has one.
  for (const [entryId, second, path] of [["a", 0.875, "productionSecond"], ["b", 0.5, "entryId"]] as const) {
    const told: ReturnType<typeof reader.layerStaged> = reader.layerStaged(entryId, second);
    assert.ok(!told.success);
    assert.deepEqual(told.errors.map(({ segments }) => segments), [[path]]);
  }
});

test("keeps the opening sample apart from the encoded grid", (): void => {
  for (const numerator of [24, 30, 60]) {
    const grid = { origin: 0, rate: { numerator, denominator: 1 } };
    assert.equal(gridSamples(grid, [0, 1]).value?.length, numerator);
    assert.deepEqual(gridSamples(grid, [1 / numerator, 2 / numerator]).value, [
      { filmSecond: 1 / numerator, productionSecond: null, origin: { type: "frame", index: 1 } },
    ]);
    assert.deepEqual(gridSamples(grid, [0.001, 0.005]).value, [
      { filmSecond: 0.001, productionSecond: null, origin: { type: "start" } },
    ]);
  }
});

test("prepareProduction populates ProductionReader.cuts across a hard cut in the same scene", (): void => {
  const origin = { x: 0, y: 0, z: 0 };
  const motion: IAutoMovieStagedMotion = postMotion(origin, origin);
  const sequence: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence> = {
    id: "film",
    name: null,
    type: "sequence",
    rate: { numerator: 24, denominator: 1 },
    entries: [
      {
        type: "play",
        id: "wide",
        shot: { type: "reference", target: "shot", id: "shot-wide" },
        trim: { type: "seconds", start: 0, duration: 1 },
        playbackRate: 1,
        transition: null,
      },
      {
        type: "play",
        id: "close",
        shot: { type: "reference", target: "shot", id: "shot-close" },
        trim: { type: "seconds", start: 1, duration: 1 },
        playbackRate: 1,
        transition: null,
      },
    ],
  };
  const source = { start: exactSeconds(0), end: exactSeconds(2), events: [] };
  const edit: ReturnType<typeof layoutEdit> = layoutEdit(
    sequence,
    new Map([
      ["wide", source],
      ["close", source],
    ]),
  );
  assert.ok(edit.success);

  function binding(id: string, z: number): IBinding {
    return {
      scene: { target: "scene", id: "yard", scope: [] },
      environment: { target: "environment", id: "court", scope: [] },
      range: source,
      staging: {
        selection: { target: "staging", id: "yard" },
        tolerance: { distance: 5e-3, angle: 0.1, time: 1e-4 },
        replaces: new Map(),
        grounds: new Set(),
        compiled: { motion, report: { statements: [] } },
      },
      shot: {
        id,
        lightSet: null,
        lens: {
          near: 0.1,
          far: 100,
          focalLength: 50,
          sensorWidth: 50,
          sensorHeight: 50,
          shiftX: 0,
          shiftY: 0,
        },
        exposure: { aperture: 5.6, shutter: 0.02, iso: 100, circleOfConfusion: 0.03 },
        focus: { type: "distance", metres: z },
        clearance: { type: "refuse", radius: 0 },
        solve: { type: "continuous" },
        subjects: [
          {
            id: "post",
            frames: [
              { type: "body", body: "post", frame: "top" },
              { type: "body", body: "post", frame: "base" },
            ],
            hard: null,
            dead: null,
          },
        ],
        events: [],
        placement: {
          type: "fixed",
          frame: {
            position: { x: 0, y: 0, z },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
      },
    } as unknown as IBinding;
  }

  let compiled: number = 0;
  let displayReads: number = 0;
  let instanceReads: number = 0;
  const compiledEnv = { id: "court", placements: [], space: null } as unknown;
  const plantedSet = {
    path: ["court", "grove"] as const,
    frame: { position: { x: 2, y: 0, z: -3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    prototypes: [{ id: "pine", model: { type: "model-publication", id: "pub:pine" } }],
    transforms: Array.from({ length: 6 }, (_, i) => ({
      id: `plant-${i}`,
      prototype: "pine",
      translation: { x: i, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    })),
  };
  const request: IAutoMovieCompilerRequest = {
    environment: {
      compile: () => {
        ++compiled;
        return { success: true, value: compiledEnv };
      },
      display: () => {
        ++displayReads;
        return { success: true, value: [] };
      },
      instances: () => {
        ++instanceReads;
        return { success: true, value: [plantedSet] };
      },
      lights: () => ({ success: true, value: null }),
    },
  } as unknown as IAutoMovieCompilerRequest;
  const queries: ReturnType<typeof filmQueries> = {
    projection: (_req: unknown, lens: Parameters<typeof projection>[0]) => ({
      success: true,
      value: projection(lens),
    }),
    exposure: (_req: unknown, input: Parameters<typeof exposure>[0]) => ({
      success: true,
      value: exposure(input),
    }),
    placement: (_req: unknown, key: Parameters<typeof placeCamera>[0]) => ({
      success: true,
      value: placeCamera(key),
    }),
  } as unknown as ReturnType<typeof filmQueries>;

  const prepared: ReturnType<typeof prepareProduction> = prepareProduction(
    request,
    queries,
    {
      edit: edit.value,
      sequence,
      bindings: new Map([
        ["wide", binding("shot-wide", 4)],
        ["close", binding("shot-close", 2)],
      ]),
    },
  );
  if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
  // Both shots play one scene, so its environment, display, instances and motion are prepared once (#8760).
  assert.equal(compiled, 1);
  assert.equal(displayReads, 1);
  assert.equal(instanceReads, 1);
  const wideFrame = prepared.value.read(0.5);
  const closeFrame = prepared.value.read(1.5);
  assert.ok(wideFrame.success && closeFrame.success);
  if (wideFrame.value.picture.type !== "play" || closeFrame.value.picture.type !== "play")
    throw new Error("expected single-play pictures");
  assert.equal(wideFrame.value.picture.view.instances?.length, 1);
  assert.equal(wideFrame.value.picture.view.instances?.[0]!.transforms.length, 6);
  assert.strictEqual(
    wideFrame.value.picture.view.instances,
    closeFrame.value.picture.view.instances,
  );
  assert.equal(instanceReads, 1);
  const [wide, close] = ["wide", "close"].map((id) => prepared.value.plays.get(id)!.staged.names);
  assert.equal(wide, close);
  assert.equal(prepared.value.cuts.length, 1);
  const [cut] = prepared.value.cuts;
  assert.equal(cut!.outgoing, "wide");
  assert.equal(cut!.incoming, "close");
  assert.equal(cut!.subjects.length, 1);
  assert.equal(cut!.subjects[0]!.id, "post");
  assert.equal(cut!.subjects[0]!.missing, null);
  assert.ok(Math.abs(cut!.subjects[0]!.size! - 1) < 1e-12);
  assert.ok(Math.abs(cut!.subjects[0]!.turn!) < 1e-12);
});

test("two-shot pair placement follows both cut-side lenses and independent inspection", (): void => {
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const post: IAutoMovieVector3 = { x: 0, y: 0, z: -4 };
  const base: IAutoMovieVector3 = { x: 0, y: -0.5, z: -4 };
  const top: IAutoMovieVector3 = { x: 0, y: 0.5, z: -4 };
  const requested = [{ x: 0.4, y: 0.6 }, { x: 0.6, y: 0.4 }] as const;
  const subjects = [
    { id: "base", frames: [{ type: "body", body: "post", frame: "base" }], hard: null, dead: null },
    { id: "top", frames: [{ type: "body", body: "post", frame: "top" }], hard: null, dead: null },
  ];
  const placement = {
    type: "pair", regions: ["base", "top"],
    points: [requested[0], requested[1]], theta: 1, phi: 0, up: { x: 0, y: 0, z: 1 },
  };
  const motion: IAutoMovieStagedMotion = postMotion(post, origin);
  const sequence: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence> = {
    id: "film", name: null, type: "sequence", rate: { numerator: 24, denominator: 1 },
    entries: [
      { type: "play", id: "wide", shot: { type: "reference", target: "shot", id: "shot-wide" },
        trim: { type: "seconds", start: 0, duration: 1 }, playbackRate: 1, transition: null },
      { type: "play", id: "close", shot: { type: "reference", target: "shot", id: "shot-close" },
        trim: { type: "seconds", start: 1, duration: 1 }, playbackRate: 1, transition: null },
    ],
  };
  const source = { start: exactSeconds(0), end: exactSeconds(2), events: [] };
  const edit: ReturnType<typeof layoutEdit> = layoutEdit(sequence, new Map([["wide", source], ["close", source]]));
  if (!edit.success || edit.value === null) assert.fail("edit layout failed");
  const editValue = edit.value;
  function binding(id: string, focalLength: number, adjustments: IBinding["shot"]["adjustments"] = []): IBinding {
    return {
      scene: { target: "scene", id: "yard", scope: [] },
      environment: { target: "environment", id: "court", scope: [] },
      range: source,
      staging: {
        selection: { target: "staging", id: "yard" },
        tolerance: { distance: 5e-3, angle: 0.1, time: 1e-4 },
        replaces: new Map(), grounds: new Set(),
        compiled: { motion, report: { statements: [] } },
      },
      shot: {
        id, lightSet: null,
        lens: { near: 0.1, far: 100, focalLength, sensorWidth: 50, sensorHeight: 50, shiftX: 0, shiftY: 0 },
        exposure: { aperture: 5.6, shutter: 0.02, iso: 100, circleOfConfusion: 0.03 },
        focus: { type: "distance", metres: 4 },
        clearance: { type: "refuse", radius: 0.1 },
        solve: { type: "continuous" },
        subjects, events: [], placement, adjustments,
      },
    } as unknown as IBinding;
  }
  function build(closeFocal: number, closeAdjustments: IBinding["shot"]["adjustments"] = []): ReturnType<typeof prepareProduction> {
    const request = {
      environment: {
        compile: () => ({ success: true, value: { id: "court", placements: [], space: null } }),
        display: () => ({ success: true, value: [] }),
        instances: () => ({ success: true, value: [] }),
        lights: () => ({ success: true, value: null }),
      },
    } as unknown as IAutoMovieCompilerRequest;
    const queries = {
      projection: (_req: unknown, lens: Parameters<typeof projection>[0]) => ({ success: true, value: projection(lens) }),
      exposure: (_req: unknown, input: Parameters<typeof exposure>[0]) => ({ success: true, value: exposure(input) }),
      placement: (_req: unknown, key: Parameters<typeof placeCamera>[0]) => ({ success: true, value: placeCamera(key) }),
    } as unknown as ReturnType<typeof filmQueries>;
    return prepareProduction(request, queries, {
      edit: editValue, sequence,
      bindings: new Map([
        ["wide", binding("shot-wide", 50)],
        ["close", binding("shot-close", closeFocal, closeAdjustments)],
      ]),
    });
  }
  const prepared = build(25);
  assert.ok(prepared.success);
  const wide = prepared.value.plays.get("wide")!;
  const close = prepared.value.plays.get("close")!;
  const wideLeft = wide.read(1, "left");
  const closeRight = close.read(1);
  assert.ok(wideLeft.success && closeRight.success);
  assert.equal(wideLeft.value.lens.focalLength, 50);
  assert.equal(closeRight.value.lens.focalLength, 25);
  assert.notDeepEqual(wideLeft.value.projection, closeRight.value.projection);
  assert.notDeepEqual(wideLeft.value.camera.position, closeRight.value.camera.position);
  for (const [view, requestedPoints] of [[wideLeft.value, requested], [closeRight.value, requested]] as const) {
    for (const [i, point] of [base, top].entries()) {
      const seen = picturePoint({ camera: view.camera, projection: view.projection }, point);
      assert.ok(seen);
      assert.ok(Math.abs(seen.x - requestedPoints[i]!.x) <= 1e-9);
      assert.ok(Math.abs(seen.y - requestedPoints[i]!.y) <= 1e-9);
    }
  }
  function viewOf(reader: IShotReader, second: number, side?: "left" | "right"): IAutoMovieFilmView {
    const result = reader.read(second, side);
    if (!result.success || result.value === null) assert.fail("expected a film view");
    return result.value;
  }
  // Alternating sides repeatedly keep each side's own lens and camera.
  for (let k = 0; k < 3; k++) {
    assert.deepEqual(viewOf(wide, 1, "left").lens, wideLeft.value.lens);
    assert.deepEqual(viewOf(close, 1).lens, closeRight.value.lens);
    assert.deepEqual(viewOf(wide, 1, "left").camera, wideLeft.value.camera);
    assert.deepEqual(viewOf(close, 1).camera, closeRight.value.camera);
  }
  // One-sided lens edit changes only that side.
  const edited = build(35);
  if (!edited.success || edited.value === null) assert.fail("expected an edited production");
  const editedWide = edited.value.plays.get("wide")!;
  const editedClose = edited.value.plays.get("close")!;
  assert.deepEqual(viewOf(editedWide, 1, "left").camera, wideLeft.value.camera);
  assert.notDeepEqual(viewOf(editedClose, 1).projection, closeRight.value.projection);
  // A failed rebind on the incoming side leaves the outgoing side readable.
  const failed = build(25, [{
    channel: { kind: "pointer", pointer: "/lens/far", valueType: "scalar" },
    times: [0, 1], values: [100, 0.05], interpolation: "step",
  }]);
  assert.equal(failed.success, false);
  assert.ok(failed.value !== null, JSON.stringify(failed.errors));
  assert.ok(failed.value.plays.get("wide")!.read(1, "left").success);
  assert.equal(failed.value.plays.get("close")!.read(1).success, false);
  // The production reader delivers one incoming sample at the half-open cut and keeps both left/right limits distinct.
  const delivered = prepared.value.read(1);
  assert.ok(delivered.success && delivered.value.picture.type === "play");
  assert.equal(delivered.value.picture.entryId, "close");
  const leftLimit = prepared.value.present(1, "left");
  const rightLimit = prepared.value.present(1, "right");
  assert.ok(leftLimit.success && rightLimit.success);
  // Terminal-left and start-right inspection see the same pair camera with an independent blocker.
  function inspected(
    play: IShotReader,
    side: "left" | "right",
    originType: "terminal" | "start",
  ): { result: string; blocker: string | null } {
    const view = play.read(1, side === "left" ? "left" : undefined);
    assert.ok(view.success);
    const midpoint: IAutoMovieVector3 = {
      x: (view.value.camera.position.x + base.x) / 2,
      y: (view.value.camera.position.y + base.y) / 2,
      z: (view.value.camera.position.z + base.z) / 2,
    };
    const stagedMotion = pairMotion(motion, postMotion(midpoint, origin), "wall");
    const staged = prepareTestScene(stagedMotion, { subjects, radius: 0.1 });
    assert.ok(staged.success);
    const wrapped = {
      ...play,
      staged: staged.value,
      read: (second: number, readSide?: "left" | "right") => {
        const original = play.read(second, readSide);
        return original.success
          ? { ...original, value: { ...original.value, staged: { motion: stagedMotion, sample: staged.value.read(second, readSide) } } }
          : original;
      },
    };
    const sample = inspectSample(
      { target: "base", check: "visibility" } as unknown as Parameters<typeof inspectSample>[0],
      wrapped as unknown as Parameters<typeof inspectSample>[1],
      { filmSecond: 1, productionSecond: null, origin: { type: originType } },
    );
    return { result: sample.result, blocker: sample.blocker };
  }
  assert.deepEqual(inspected(wide, "left", "terminal"), { result: "violated", blocker: "wall/post" });
  assert.deepEqual(inspected(close, "right", "start"), { result: "violated", blocker: "wall/post" });
});

test("ProductionReader.layerTime uses lightweight probe without invoking full read", (): void => {
  const play = {
    type: "play",
    id: "a",
    shot: { type: "reference", target: "shot", id: "s" },
    trim: { type: "seconds", start: 1, duration: 2 },
    playbackRate: 1,
    transition: null,
  } as const;
  const sequence: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence> = {
    id: "film",
    name: null,
    type: "sequence",
    rate: { numerator: 24, denominator: 1 },
    entries: [play],
  };
  const source = { start: exactSeconds(0), end: exactSeconds(4), events: [] };
  const edit: ReturnType<typeof layoutEdit> = layoutEdit(
    sequence,
    new Map([["a", source]]),
  );
  assert.ok(edit.success);
  let readCalls: number = 0;
  let probeCalls: number = 0;
  const stub = {
    read: () => {
      ++readCalls;
      return { success: true, value: { shotId: "s" } };
    },
    probe: () => {
      ++probeCalls;
      return { success: true, value: true };
    },
  } as unknown as IShotReader;
  const reader: ProductionReader = new ProductionReader(
    { edit: edit.value, sequence, bindings: new Map() },
    new Map([["a", stub]]),
    [],
  );
  const result = reader.layerTime("a", 0.5);
  assert.ok(result.success);
  assert.equal(result.value, 1.5);
  assert.equal(probeCalls, 1);
  assert.equal(readCalls, 0);
});

test("clock planning and presentation keep identical partial and absent layers at both limits", (): void => {
  const play = { type: "play", id: "a", shot: { type: "reference", target: "shot", id: "s" },
    trim: { type: "seconds", start: 1, duration: 1 }, playbackRate: 1,
    transition: { kind: "crossDissolve", inOffset: 0.25, outOffset: 0.25 } } as const;
  const sequence: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence> = {
    id: "film", name: null, type: "sequence", rate: { numerator: 24, denominator: 1 },
    entries: [play, { ...play, id: "b", transition: null }],
  };
  const source = { start: exactSeconds(0), end: exactSeconds(3), events: [] };
  const edit = layoutEdit(sequence, new Map([["a", source], ["b", source]]));
  assert.ok(edit.success);
  const visits: string[] = [];
  function shot(id: string): IShotReader {
    const failure = filmFinding("film.prepare", "framing", ["placement"], id, "A frame", id, "Place the camera.");
    const warning = { ...failure, severity: "warning" as const, reason: id + " advice" };
    function sample(kind: string, second: number, side: string | undefined) {
      visits.push([kind, id, second, side].join("/"));
      return { success: false, errors: [failure], warnings: [warning],
        value: id === "b" ? null : kind === "probe" ? true : { shotId: "s" } };
    }
    return {
      binding: { shot: { id: "s" } },
      read: (second: number, side?: string) => sample("read", second, side),
      probe: (second: number, side?: string) => sample("probe", second, side),
    } as unknown as IShotReader;
  }
  const reader = new ProductionReader({ edit: edit.value, sequence, bindings: new Map() },
    new Map([["a", shot("a")], ["b", shot("b")]]), []);
  for (const side of ["right", "left"] as const) {
    const plan = reader.plan(1, side);
    const picture = reader.present(1, side);
    assert.ok(plan.success && picture.success);
    assert.deepEqual(plan.warnings, picture.warnings);
    assert.deepEqual(plan.warnings?.map(({ reason }) => reason), ["a", "b", "a advice", "b advice"]);
    assert.deepEqual(plan.value, {
      productionSecond: 1, live: side === "left" ? "a" : "b", shown: "a", picture: { type: "stack", layers: [
        { layer: { type: "play", entryId: "a", view: { shotId: "s", shotSecond: 2 } }, weight: 0.5 },
      ] },
    });
  }
  assert.deepEqual(visits, ["right", "left"].flatMap((side) =>
    ["probe", "read"].flatMap((kind) => [`${kind}/a/2/${side}`, `${kind}/b/1/${side}`])));
});

test("retained ProductionReader preserves preparation findings across reused prepare, layout and events", (): void => {
  const play = {
    type: "play",
    id: "a",
    shot: { type: "reference", target: "shot", id: "s" },
    trim: { type: "seconds", start: 0, duration: 1 },
    playbackRate: 1,
    transition: null,
  } as const;
  const sequence: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence> = {
    id: "film",
    name: null,
    type: "sequence",
    rate: { numerator: 24, denominator: 1 },
    entries: [play],
  };
  const source = { start: exactSeconds(0), end: exactSeconds(2), events: [] };
  const edit = layoutEdit(sequence, new Map([["a", source]]));
  assert.ok(edit.success);
  const missingEvent = filmFinding(
    "film.events",
    "edit",
    ["entries", 0, "requiredEvents", 0],
    "cue-1",
    "One visible shot event",
    "The event is missing or ambiguous in this play.",
    "Check this occurrence's trim and event id.",
  );
  const advice = {
    ...missingEvent,
    severity: "warning" as const,
    reason: "Trim clamped to source end.",
  };
  const reader = new ProductionReader(
    { edit: edit.value, sequence, bindings: new Map() },
    new Map(),
    [],
    [],
    [],
    { errors: [missingEvent], warnings: [advice] },
  );
  assert.deepEqual(
    reader.preparationFindings.errors.map(({ path }) => path),
    [missingEvent.path],
  );
  assert.deepEqual(
    reader.preparationFindings.warnings.map(({ reason }) => reason),
    ["Trim clamped to source end."],
  );
  const ops = sequenceOperations(
    {} as unknown as IAutoMovieCompilerRequest,
    {} as unknown as ReturnType<typeof filmQueries>,
  );
  for (const res of [ops.prepare(reader), ops.layout(reader), ops.events(reader),
    ops.schedule(reader), statelessFilm().schedule(reader), statelessFilm().events(reader)] as const) {
    assert.ok(res.success);
    assert.deepEqual(
      res.warnings?.map(({ severity, path }) => [severity, path]),
      [["error", missingEvent.path], ["warning", advice.path]],
    );
    Reflect.set(res.warnings![0]!, "path", "changed");
  }
  // Memoized schedule snapshot reuses scheduleEdit across repeated statelessFilm().schedule(reader) reads (#8759).
  const firstSnap = reader.scheduleSnapshot();
  const secondSnap = reader.scheduleSnapshot();
  assert.strictEqual(secondSnap, firstSnap);
  const s1 = statelessFilm().schedule(reader);
  const s2 = statelessFilm().schedule(reader);
  assert.ok(s1.success && s2.success);
  assert.strictEqual(s2.value, s1.value);
  assert.equal(s1.value.frames.length, 24);
  assert.equal(Reflect.set(s1.value.frames[0]!, "live", "changed"), false);
  assert.equal(s2.value.frames[0]?.live, "a");

  // prepareStages memoizes environment.instances per compiled environment (#8760).
  let instanceReads: number = 0;
  const envA = { id: "env-a" } as unknown as Parameters<ReturnType<typeof prepareStages>["instances"]>[0];
  const envB = { id: "env-b" } as unknown as Parameters<ReturnType<typeof prepareStages>["instances"]>[0];
  const stages = prepareStages({
    environment: {
      compile: () => ({ success: true, value: envA }),
      display: () => ({ success: true, value: [] }),
      instances: () => {
        ++instanceReads;
        return { success: true, value: [] };
      },
    },
  } as unknown as IAutoMovieCompilerRequest);
  const firstInst = stages.instances(envA);
  const secondInst = stages.instances(envA);
  assert.strictEqual(secondInst, firstInst);
  assert.equal(instanceReads, 1);
  stages.instances(envB);
  assert.equal(instanceReads, 2);
});

test("reports full shot duration for a fixed camera inside a backdrop and uses pushed positions", (): void => {
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const identity = { x: 0, y: 0, z: 0, w: 1 } as const;
  const makeFilm = (props: {
    readonly position: IAutoMovieVector3;
    readonly push?: boolean;
  }): IAutoMovieCompilerFilm => {
    const motion = postMotion({ x: 0, y: 0.5, z: -4 }, origin);
    const compiledEnvironment: IAutoMovieEnvironment = {
      id: "stage-env",
      spaces: [],
      placements: [
        {
          id: "painted-pillar",
          entryId: "painted-pillar",
          path: ["painted-pillar"],
          iterations: [],
          frame: { position: origin, rotation: identity },
          model: null,
          bounds: {
            min: { x: -1, y: -1, z: -1 },
            max: { x: 1, y: 1, z: 1 },
          },
          anchored: true,
          anchoredParts: [],
        },
      ],
    };
    const members: readonly object[] = [
      {
        type: "environment",
        id: "stage-env",
        entries: [
          {
            id: "painted-pillar",
            content: {
              type: "object",
              model: { type: "reference", target: "model", id: "pillar-model" },
              minimumViewingDistance: 1,
            },
          },
        ],
      },
      {
        type: "staging",
        id: "stage",
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        bodies: [{ id: "post", rig: { type: "rig", id: "post" } }],
      },
      {
        type: "scene",
        id: "yard",
        name: null,
        environment: { type: "reference", target: "environment", id: "stage-env" },
        staging: { type: "reference", target: "staging", id: "stage" },
      },
      {
        type: "shot",
        id: "shot-1",
        name: null,
        scene: { type: "reference", target: "scene", id: "yard" },
        source: {
          start: { type: "second", seconds: 0 },
          end: { type: "second", seconds: 1 },
        },
        lens: {
          focalLength: 50,
          sensorWidth: 36,
          sensorHeight: 24,
          shiftX: 0,
          shiftY: 0,
          near: 0.1,
          far: 100,
        },
        focus: { type: "distance", metres: 4 },
        exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
        clearance: props.push
          ? { type: "push", radius: 0.1, safe: { type: "anchor", anchor: ["safe"] } }
          : { type: "refuse", radius: 0.1 },
        solve: { type: "track" },
        lightSet: null,
        subjects: [
          {
            id: "hero",
            frames: [{ type: "body", body: "post", frame: "base" }],
            hard: null,
            dead: null,
          },
        ],
        placement: {
          type: "fixed",
          frame: { position: props.position, rotation: identity },
        },
      },
      {
        type: "sequence",
        id: "edit",
        name: null,
        rate: { numerator: 2, denominator: 1 },
        entries: [
          {
            type: "play",
            id: "play-1",
            shot: { type: "reference", target: "shot", id: "shot-1" },
            trim: { type: "seconds", start: 0, duration: 1 },
            playbackRate: 1,
            transition: null,
            continuity: [],
          },
        ],
      },
    ];
    const registry: IAutoMovieCompilerRegistry = {
      register(definition) {
        return (context, key) => definition.execute(context, key);
      },
    };
    const bind = AutoMovieFilmOperations.install(registry);
    const context: IAutoMovieCompilerQueryContext = {
      digest: (): string => "sha256:fixed-backdrop",
      size: (): number => 0,
      index: (): readonly never[] => [],
      member(target: string, id: string, scope: readonly IAutoMovieCompilerOwner[] = []) {
        const found = scope.length
          ? undefined
          : members.find((item) => {
              const record = item as Record<string, unknown>;
              return record.type === target && record.id === id;
            });
        return found
          ? ({
              id,
              field: (name: string) => ({ value: (found as Record<string, unknown>)[name] }),
            } as unknown as ReturnType<IAutoMovieCompilerQueryContext["member"]>)
          : undefined;
      },
      service<Input, Output>(
        _name: string,
        fn: (input: Input) => Output,
        input: Input,
      ): Output {
        return fn(input);
      },
    };
    const request: IAutoMovieCompilerRequest = {
      run: (_site: unknown, ask: (ctx: IAutoMovieCompilerQueryContext) => unknown) => ask(context),
      with: (): IAutoMovieCompilerRequest => request,
      environment: {
        compile: () => ({ success: true, value: compiledEnvironment }),
        display: () => ({ success: true, value: [] }),
        instances: () => ({ success: true, value: [] }),
        lights: () => ({ success: true, value: null }),
        lightSets: () => ({ success: true, value: [] }),
        anchor: ({ path }: { readonly path: readonly string[] }) =>
          path[0] === "safe"
            ? {
                success: true,
                value: {
                  path,
                  frame: { position: { x: 0, y: 4, z: 0 }, rotation: identity },
                },
              }
            : { success: false, value: null, errors: [] },
        collisionWorld: () => ({
          success: true,
          value: {
            key: "world-1",
            anchored: props.push
              ? [
                  {
                    id: "shield",
                    entryId: "shield",
                    partId: "shield",
                    anchored: true,
                    material: "stone",
                    frame: { position: { x: 0, y: 2.2, z: 0 }, rotation: identity },
                    geometry: { kind: "box", halfExtents: { x: 2, y: 0.1, z: 2 } },
                    bounds: {
                      min: { x: -2, y: 2.1, z: -2 },
                      max: { x: 2, y: 2.3, z: 2 },
                    },
                  },
                ]
              : [],
            movable: [],
          },
        }),
      },
      staging: {
        compile: () => ({
          success: true,
          value: {
            motion,
            report: {
              id: "stage",
              interval: motion.interval,
              tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
              findings: [],
            },
          },
        }),
      },
    } as unknown as IAutoMovieCompilerRequest;
    return bind(request);
  };

  // 1. Fixed camera inside [-1, 1]^3 over [0, 1] reports full duration [0, 1] (not [0, 0]) and stays drawable.
  const insideFilm = makeFilm({ position: origin });
  const prepared = insideFilm.prepare("edit");
  assert.ok(prepared.success, "Drawable production must be preserved alongside backdrop breach");
  const breach = (prepared.warnings ?? []).find(
    (w) => w.segments.includes("minimumViewingDistance"),
  );
  assert.ok(breach !== undefined, "Expected backdrop minimumViewingDistance finding on fixed camera");
  assert.equal(breach.severity, "error");
  assert.deepEqual(breach.value, { start: 0, end: 1, minimumDistance: 0 });
  const frame = prepared.value.read(0.5);
  assert.ok(frame.success && frame.value.picture.type === "play");

  // 2. Clear control: fixed camera at (0, 3, 0) stays 2 m from [-1, 1]^3 (>= 1 m limit).
  const clearFilm = makeFilm({ position: { x: 0, y: 3, z: 0 } });
  const clearPrep = clearFilm.prepare("edit");
  assert.ok(clearPrep.success);
  assert.equal(
    (clearPrep.warnings ?? []).filter((w) => w.segments.includes("minimumViewingDistance")).length,
    0,
  );

  // 3. Fixed camera with clearance.push: barrier at y = 2.1..2.3 stops push from safe (0,4,0) above y = 2.3
  //    (>= 1.3 m from [-1,1]^3), so the resolved pushed camera clears the 1 m backdrop limit.
  const pushedFilm = makeFilm({ position: origin, push: true });
  const pushedPrep = pushedFilm.prepare("edit");
  assert.ok(pushedPrep.success);
  assert.equal(
    (pushedPrep.warnings ?? []).filter((w) => w.segments.includes("minimumViewingDistance")).length,
    0,
  );
  const pushedFrame = pushedPrep.value.read(0.5);
  assert.ok(pushedFrame.success && pushedFrame.value.picture.type === "play");
  assert.ok(pushedFrame.value.picture.view.camera.position.y > 2.2);
});
