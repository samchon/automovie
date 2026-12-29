import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieFilmView,
  IAutoMovieMaterial,
  IAutoMoviePracticalSurfaceTrack,
  IAutoMovieSurfaceGraphicLayerFootage,
  IAutoMovieSurfaceGraphicLayerShot,
  IAutoMovieSurfaceGraphicTrack,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieFilmFrameClock } from "../../operations/AutoMovieFilmFrameClock";
import { AutoMovieFilmOperations } from "../../operations/AutoMovieFilmOperations";
import { mirrorPicturePoint } from "../camera/mirrorPicturePoint";
import { postMotion } from "../test/staged/postMotion";
import { practicalMaterials } from "./practicalMaterials";
import { prepareRidingPlaces } from "./prepareRidingPlaces";
import { resolveShotScreenLayers } from "./resolveShotScreenLayers";
import { surfaceGraphics } from "./surfaceGraphics";

const draws: IAutoMovieCompilerEnvironment.IDraw[] = [{ placement: "reader", model: {
  id: "display", name: null, origin: "generated", asset: null, body: null,
  parts: [{ id: "screen", name: null, material: "dark", transform: null, attachedBone: null,
    geometry: { type: "primitive", shape: { type: "box", width: 1, height: 0.05, depth: 1 } } }],
  materials: ["dark", "lit"].map((id: string, value: number): IAutoMovieMaterial => ({
    id, name: null, baseColor: { r: value, g: value, b: value, a: 1, hex: null }, metallic: 0, roughness: 1,
    emissive: null, opacity: 1, baseColorTexture: null,
  })),
  affordances: [{ id: "face", width: 1, depth: 1, extent: null, frame: {
    translation: { x: 0, y: 0.025, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
  } }],
} }];
const material: IAutoMoviePracticalSurfaceTrack = { node: "reader", part: "screen",
  keys: [{ time: 0, material: "dark" }, { time: 0.5, material: "lit" }] };
const graphic: IAutoMovieSurfaceGraphicTrack = { node: "reader", surface: "face", keys: [
  { time: 0, graphic: { emission: { kind: "printed" }, background: null, layers: [] } },
  { time: 0.5, graphic: { emission: { kind: "emissive", luminance: 100 }, background: null, layers: [] } },
] };

test("material and graphic keys share shot-local limits in arbitrary read order", (): void => {
  const materials: ReturnType<typeof practicalMaterials> = practicalMaterials({ practicalSurfaces: [material] }, draws, 1);
  const pictures: ReturnType<typeof surfaceGraphics> = surfaceGraphics({ surfaceGraphics: [graphic] }, draws, 1);
  assert.ok(materials.success && pictures.success);
  for (const [t, side, key] of [[1, "left", 1], [0.5, undefined, 1], [0, undefined, 0],
    [0.5, "left", 0], [0.5, "right", 1]] as const) {
    assert.equal(materials.value(t, side)[0]?.material, material.keys[key]!.material);
    assert.deepEqual(pictures.value(t, side), [{ node: "reader", surface: "face", key, graphic: graphic.keys[key]!.graphic }]);
  }
});

test("tracks on different slots of one part run side by side", (): void => {
  const both: ReturnType<typeof practicalMaterials> = practicalMaterials(
    { practicalSurfaces: [{ ...material, slot: 0 }, { ...material, slot: 2 }] }, draws, 1);
  assert.ok(both.success);
  assert.deepEqual(both.value(0).map(({ slot }): unknown => slot), [0, 2]);
  for (const slot of [undefined, 2]) {
    const taken: ReturnType<typeof practicalMaterials> = practicalMaterials(
      { practicalSurfaces: [{ ...material, slot: 2 }, { ...material, ...(slot === undefined ? {} : { slot }) }] }, draws, 1);
    assert.ok(!taken.success);
    assert.deepEqual(taken.errors.map(({ segments }) => segments), [["practicalSurfaces", 1]]);
    assert.deepEqual(taken.value(0).map((surface): unknown => surface.slot), [2]);
  }
});

test("leaves out the track without a target and the key without a time, and shows the others", (): void => {
  const [dark, lit] = material.keys;
  const [printed, bright] = graphic.keys;
  // The tracks, the drawn models, the seconds, where each fault is, and what is seen at 0.75 s.
  for (const [keys, shown, seconds, segments, seen] of [
    [[material.keys], [], 1, [["practicalSurfaces", 0]], []],
    [[material.keys, material.keys], draws, 1, [["practicalSurfaces", 1]], ["lit"]],
    [[material.keys], draws, 0.5, [["practicalSurfaces", 0, "keys", 1]], ["dark"]],
    [[[lit!]], draws, 1, [["practicalSurfaces", 0, "keys"]], ["lit"]],
    [[[dark!, { time: 0.5, material: "red" }]], draws, 1, [["practicalSurfaces", 0, "keys", 1]], ["dark"]],
  ] as const) {
    const read: ReturnType<typeof practicalMaterials> = practicalMaterials(
      { practicalSurfaces: keys.map((track) => ({ ...material, keys: [...track] })) }, shown, seconds);
    assert.ok(!read.success);
    assert.deepEqual(read.errors.map((error) => error.segments), segments);
    assert.deepEqual(read.value(0.75).map((surface): string => surface.material), seen);
  }
  for (const [keys, shown, seconds, segments, seen] of [
    [[graphic.keys], [], 1, [["surfaceGraphics", 0]], []],
    [[graphic.keys, graphic.keys], draws, 1, [["surfaceGraphics", 1]], [1]],
    [[graphic.keys], draws, 0.5, [["surfaceGraphics", 0, "keys", 1]], [0]],
    // A key keeps its declared position when one before it cannot be drawn.
    [[[{ ...printed!, time: -1 }, bright!]], draws, 1, [["surfaceGraphics", 0], ["surfaceGraphics", 0, "keys", 0]], [1]],
  ] as const) {
    const read: ReturnType<typeof surfaceGraphics> = surfaceGraphics(
      { surfaceGraphics: keys.map((track) => ({ ...graphic, keys: [...track] })) }, shown, seconds);
    assert.ok(!read.success);
    assert.deepEqual(read.errors.map((error) => error.segments), segments);
    assert.deepEqual(read.value(0.75).map(({ key }): number => key), seen);
  }
});

test("shows another shot at its own second", (): void => {
  // Guard monitor replays corridor shot starting at source second 1.5 at half speed:
  // at screen second 2.0 it MUST show source second 2.5!
  const replayLayer: IAutoMovieSurfaceGraphicLayerShot = {
    kind: "shot",
    x: 0,
    y: 0,
    width: 1,
    height: 1,
    shot: "corridor",
    trimStart: 1.5,
    trimEnd: 4.5,
    rate: 0.5,
    afterEnd: "hold",
    pixels: 128,
  };
  const loopLayer: IAutoMovieSurfaceGraphicLayerShot = {
    ...replayLayer,
    trimStart: 1.0,
    trimEnd: 3.0,
    rate: 1.0,
    afterEnd: "loop",
  };
  const darkLayer: IAutoMovieSurfaceGraphicLayerShot = {
    ...replayLayer,
    trimStart: 0,
    trimEnd: 2.0,
    rate: 1.0,
    afterEnd: "dark",
  };
  const missingFootageLayer: IAutoMovieSurfaceGraphicLayerFootage = {
    kind: "footage",
    x: 0,
    y: 0,
    width: 1,
    height: 1,
    source: { type: "sequence", frames: ["f0", "f1"] },
    fps: 24,
    trimStart: 0,
    trimEnd: 2.0,
    afterEnd: "hold",
  };

  const shots = new Map([
    [
      "guard-room",
      { duration: 10, layers: [replayLayer, loopLayer, darkLayer] },
    ],
    ["corridor", { duration: 10, layers: [] }],
  ]);

  const at2 = resolveShotScreenLayers({
    shots,
    shotId: "guard-room",
    screenSecond: 2.0,
  });
  assert.equal(at2.success, true);
  assert.equal(at2.layers[0]!.sourceSecond, 2.5);
  assert.equal(at2.layers[0]!.dark, false);
  // Loop: 1.0 + 2.0*1.0 = 3.0 wraps to 1.0 in [1.0, 3.0).
  assert.equal(at2.layers[1]!.sourceSecond, 1.0);
  // Dark: 0 + 2.0*1.0 >= 2.0 goes dark!
  assert.equal(at2.layers[2]!.dark, true);
  assert.equal(at2.layers[2]!.sourceSecond, null);

  // Hold past trimEnd (screenSecond = 10 -> raw 6.5 >= 4.5) holds at 4.5!
  const at10 = resolveShotScreenLayers({
    shots,
    shotId: "guard-room",
    screenSecond: 10,
  });
  assert.equal(at10.layers[0]!.sourceSecond, 4.5);

  // Direct self-cycle (A -> A) and indirect cycle (A -> B -> A) are refused with exact chain named!
  const directCycle = resolveShotScreenLayers({
    shots: new Map([
      ["self", { duration: 5, layers: [{ ...replayLayer, shot: "self" }] }],
    ]),
    shotId: "self",
    screenSecond: 0,
  });
  assert.equal(directCycle.success, false);
  assert.ok(directCycle.findings[0]!.reason.includes("self -> self"));

  const indirectCycle = resolveShotScreenLayers({
    shots: new Map([
      ["a", { duration: 5, layers: [{ ...replayLayer, shot: "b" }] }],
      ["b", { duration: 5, layers: [{ ...replayLayer, shot: "a" }] }],
    ]),
    shotId: "a",
    screenSecond: 0,
  });
  assert.equal(indirectCycle.success, false);
  assert.ok(indirectCycle.findings[0]!.reason.includes("a -> b -> a"));

  // Footage without a frame at the asked second (sequence has 2 frames, trimEnd=2s, dark past end)
  // vs out-of-range footage frame reports finding cleanly.
  const footageCheck = resolveShotScreenLayers({
    shots: new Map([
      ["cinema", { duration: 5, layers: [{ ...missingFootageLayer, afterEnd: "loop" }] }],
    ]),
    shotId: "cinema",
    screenSecond: 0.5,
  });
  assert.equal(footageCheck.success, false);
  assert.ok(footageCheck.findings[0]!.reason.includes("no frame"));
});

test("draws a background for a feed inside a shown shot", (): void => {
  const shots = new Map([
    [
      "outer",
      {
        duration: 5,
        layers: [
          {
            kind: "shot" as const,
            x: 0,
            y: 0,
            width: 1,
            height: 1,
            shot: "inner",
            afterEnd: "hold" as const,
            pixels: 64,
          },
        ],
      },
    ],
    [
      "inner",
      {
        duration: 5,
        layers: [
          {
            kind: "feed" as const,
            camera: "hall",
            pixels: 32,
            x: 0,
            y: 0,
            width: 1,
            height: 1,
          },
        ],
      },
    ],
  ]);

  // At depth 0, outer renders inner's shot normally; at depth 1 (inside shown shot "inner"),
  // inner's own feed screen draws its graphic background only (no second-depth render).
  const outer = resolveShotScreenLayers({ shots, shotId: "outer", screenSecond: 1, depth: 0 });
  assert.equal(outer.layers[0]!.renderBackgroundOnly, false);
  const innerNested = resolveShotScreenLayers({ shots, shotId: "inner", screenSecond: 1, depth: 1 });
  assert.equal(innerNested.layers[0]!.renderBackgroundOnly, true);
  assert.equal(innerNested.layers[0]!.sourceSecond, null);
});

test("public film playback resolves shot/footage screen clocks, refuses cycles once and preserves result+findings", (): void => {
  const screenModel = draws[0]!.model;
  const secondSurfaceModel = {
    ...screenModel,
    affordances: [
      ...screenModel.affordances!,
      {
        id: "sign",
        width: 1,
        depth: 1,
        extent: null,
        frame: {
          translation: { x: 0, y: 0.025, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
      },
    ],
  };
  const envDraws: IAutoMovieCompilerEnvironment.IDraw[] = [
    { placement: "reader", model: secondSurfaceModel },
  ];
  const motion = {
    ...postMotion({ x: 0, y: 0, z: -4 }, { x: 0, y: 0, z: 0 }),
    interval: { start: 0, end: 10 },
  };
  function makeShot(
    id: string,
    tracks: readonly IAutoMovieSurfaceGraphicTrack[],
    duration: number = 10,
  ) {
    return {
      type: "shot" as const,
      id,
      name: null,
      scene: { type: "reference" as const, target: "scene" as const, id: "sc" },
      subjects: [],
      source: {
        start: { type: "second" as const, seconds: 0 },
        end: { type: "second" as const, seconds: duration },
      },
      surfaceGraphics: tracks,
      placement: {
        type: "fixed" as const,
        frame: { position: { x: 0, y: 1, z: 4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
      solve: { type: "continuous" as const },
      lens: { focalLength: 50, sensorWidth: 36, sensorHeight: 24, shiftX: 0, shiftY: 0, near: 0.1, far: 100 },
      focus: { type: "distance" as const, metres: 4 },
      exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
      clearance: { type: "refuse" as const, radius: 0.1 },
      lightSet: null,
    };
  }

  function installWithShots(
    shots: readonly ReturnType<typeof makeShot>[],
    sequenceEntries: readonly { readonly id: string; readonly shotId: string; readonly duration: number }[],
  ): {
    readonly film: IAutoMovieCompilerFilm;
    readonly shotMemberReads: number;
    readonly resetShotMemberReads: () => void;
  } {
    const members: Record<string, unknown>[] = [
      { type: "environment", id: "env" },
      { type: "staging", id: "st", bodies: [], tolerance: { distance: 0.01, angle: 0.1, time: 0.001 } },
      {
        type: "scene",
        id: "sc",
        name: null,
        staging: { type: "reference", target: "staging", id: "st" },
        environment: { type: "reference", target: "environment", id: "env" },
      },
      ...shots,
      {
        type: "sequence",
        id: "seq",
        name: null,
        rate: { numerator: 24, denominator: 1 },
        entries: sequenceEntries.map((e) => ({
          type: "play",
          id: e.id,
          shot: { type: "reference", target: "shot", id: e.shotId },
          trim: { type: "seconds", start: 0, duration: e.duration },
          playbackRate: 1,
          transition: null,
        })),
      },
    ];
    let shotMemberReads: number = 0;
    const request: IAutoMovieCompilerRequest = {
      run: (_site: unknown, evaluate: (ctx: unknown) => unknown) =>
        evaluate({
          index: () => [],
          service: (_name: string, fn: (input: unknown) => unknown, input: unknown) =>
            fn(input),
          member(target: string, id: string, scope: readonly IAutoMovieCompilerOwner[] = []) {
            if (target === "shot") ++shotMemberReads;
            const hit = scope.length ? undefined : members.find((m) => m.type === target && m.id === id);
            return hit && {
              id: hit.id,
              field: (name: string) => ({ value: hit[name] }),
            };
          },
        }),
      with: (): IAutoMovieCompilerRequest => request,
      environment: {
        compile: () => ({ success: true, value: { placements: [] } }),
        display: () => ({ success: true, value: envDraws }),
        lights: () => ({ success: true, value: null }),
        lightSets: () => ({ success: true, value: [] }),
      },
      staging: {
        compile: () => ({ success: true, value: { motion, report: { statements: [] } } }),
      },
    } as unknown as IAutoMovieCompilerRequest;
    const registry: IAutoMovieCompilerRegistry = {
      register: ({
        execute,
      }: {
        execute: (ctx: unknown, key: unknown) => unknown;
      }) => (ctx: unknown, key: unknown) => execute(ctx, key),
    } as unknown as IAutoMovieCompilerRegistry;
    return {
      film: AutoMovieFilmOperations.install(registry)(request),
      get shotMemberReads(): number {
        return shotMemberReads;
      },
      resetShotMemberReads(): void {
        shotMemberReads = 0;
      },
    };
  }

  // 1. Public film.prepare -> production.read(t) resolves shot clock (1.5 + 0.5*2.0 = 2.5),
  //    loop, dark, hold and footage frame indices, and reports missing footage frames beside the view.
  const guardShot = makeShot("guard-room", [
    {
      node: "reader",
      surface: "face",
      keys: [
        {
          time: 0,
          graphic: {
            emission: { kind: "emissive", luminance: 100 },
            background: { r: 0.1, g: 0.1, b: 0.1, a: null, hex: null },
            layers: [
              {
                kind: "shot",
                x: 0,
                y: 0,
                width: 0.5,
                height: 0.5,
                shot: "corridor",
                trimStart: 1.5,
                trimEnd: 4.5,
                rate: 0.5,
                afterEnd: "hold",
                pixels: 128,
              },
              {
                kind: "shot",
                x: 0.5,
                y: 0,
                width: 0.5,
                height: 0.5,
                shot: "corridor",
                trimStart: 1.0,
                trimEnd: 3.0,
                rate: 1.0,
                afterEnd: "loop",
                pixels: 64,
              },
              {
                kind: "shot",
                x: 0,
                y: 0.5,
                width: 0.5,
                height: 0.5,
                shot: "corridor",
                trimStart: 0,
                trimEnd: 2.0,
                rate: 1.0,
                afterEnd: "dark",
                pixels: 64,
              },
              {
                kind: "footage",
                x: 0.5,
                y: 0.5,
                width: 0.5,
                height: 0.5,
                source: { type: "sequence", frames: ["f0", "f1", "f2", "f3"] },
                fps: 2,
                trimStart: 0,
                trimEnd: 4.0,
                rate: 1.0,
                afterEnd: "loop",
              },
            ],
          },
        },
      ],
    },
  ]);
  const corridorShot = makeShot("corridor", [
    {
      node: "reader",
      surface: "face",
      keys: [
        {
          time: 0,
          graphic: {
            emission: { kind: "emissive", luminance: 80 },
            background: { r: 0.2, g: 0.2, b: 0.2, a: null, hex: null },
            layers: [{ kind: "feed", camera: "hall", pixels: 32, x: 0, y: 0, width: 1, height: 1 }],
          },
        },
      ],
    },
  ]);

  const installed = installWithShots([guardShot, corridorShot], [
    { id: "p-guard", shotId: "guard-room", duration: 10 },
  ]);
  const prepared = installed.film.prepare("seq");
  assert.ok(prepared.success, "acyclic guard-room referencing corridor prepares cleanly");

  // Work proof (N vs 2N reads): zero compiler shot-graph lookups during playback reads!
  for (const readsCount of [8, 16]) {
    installed.resetShotMemberReads();
    for (let k: number = 0; k < readsCount; ++k) {
      const sample: ReturnType<typeof prepared.value.read> =
        prepared.value.read(0.5);
      assert.ok(sample.success && sample.value.picture.type === "play");
      const sl: readonly IAutoMovieFilmView.IScreenLayer[] =
        sample.value.picture.view.surfaceGraphics[0]!.screenLayers!;
      assert.equal(sl[0]!.sourceSecond, 1.75);
      assert.equal(sl[3]!.frameIndex, 1);
      assert.equal(sl[3]!.dark, false);
    }
    assert.equal(installed.shotMemberReads, 0);
  }

  // At t = 2.0: Film publish() preserves the drawable view (success: true) while surfacing
  // the missing footage frame as a severity:"error" finding in warnings, alongside exact clocks
  // for shot 0 (2.5), shot 1 loop (1.0) and shot 2 dark (dark: true, sourceSecond: null)!
  const at2 = prepared.value.read(2.0);
  assert.ok(at2.success && at2.value.picture.type === "play");
  const missingFootage = (at2.warnings ?? []).find((e) => e.reason.includes("no frame"));
  assert.ok(missingFootage !== undefined && missingFootage.severity === "error");
  const layersAt2 = at2.value.picture.view.surfaceGraphics[0]!.screenLayers!;
  assert.equal(layersAt2[0]!.sourceSecond, 2.5);
  assert.equal(layersAt2[0]!.dark, false);
  assert.equal(layersAt2[1]!.sourceSecond, 1.0);
  assert.equal(layersAt2[2]!.dark, true);
  assert.equal(layersAt2[2]!.sourceSecond, null);
  assert.equal(layersAt2[3]!.dark, true);
  assert.equal(layersAt2[3]!.frameIndex, null);

  // At t = 8.0, hold past trimEnd 4.5 holds shot 0 at 4.5!
  const at8 = prepared.value.read(8.0);
  assert.ok(at8.success && at8.value.picture.type === "play");
  assert.equal(at8.value.picture.view.surfaceGraphics[0]!.screenLayers![0]!.sourceSecond, 4.5);

  // 2. Indirect shot cycle (a -> b -> a) is reported by public film.display with exact chain
  //    named as a severity:"error" finding while sibling valid track ("sign") stays drawable
  //    and the cyclic screen layer resolves dark (never rendering a cycle)!
  const cycleA = makeShot("a", [
    {
      node: "reader",
      surface: "sign",
      keys: [{ time: 0, graphic: { emission: { kind: "printed" }, background: null, layers: [] } }],
    },
    {
      node: "reader",
      surface: "face",
      keys: [
        {
          time: 0,
          graphic: {
            emission: { kind: "emissive", luminance: 50 },
            background: null,
            layers: [{ kind: "shot", x: 0, y: 0, width: 1, height: 1, shot: "b", afterEnd: "hold", pixels: 64 }],
          },
        },
      ],
    },
  ]);
  const cycleB = makeShot("b", [
    {
      node: "reader",
      surface: "face",
      keys: [
        {
          time: 0,
          graphic: {
            emission: { kind: "emissive", luminance: 50 },
            background: null,
            layers: [{ kind: "shot", x: 0, y: 0, width: 1, height: 1, shot: "a", afterEnd: "hold", pixels: 64 }],
          },
        },
      ],
    },
  ]);
  const cyclic = installWithShots([cycleA, cycleB], [{ id: "p-a", shotId: "a", duration: 5 }]);
  const displayed = cyclic.film.display("a");
  assert.ok(displayed.success);
  const cycleFinding = (displayed.warnings ?? []).find((e) => e.reason.includes("a -> b -> a"));
  assert.ok(cycleFinding !== undefined && cycleFinding.severity === "error");
  const cycleView = displayed.value.read(0);
  assert.ok(cycleView.success);
  assert.equal(cycleView.value.surfaceGraphics.length, 2);
  assert.equal(cycleView.value.surfaceGraphics[0]!.surface, "sign");
  assert.equal(cycleView.value.surfaceGraphics[1]!.surface, "face");
  assert.equal(cycleView.value.surfaceGraphics[1]!.screenLayers![0]!.dark, true);
  assert.equal(cycleView.value.surfaceGraphics[1]!.screenLayers![0]!.sourceSecond, null);
});

test("Film screen clock handles valid hold/loop/dark, missing duration, invalid spans and 2*MAX_VALUE finite overflow plus mirror derived overflow", (): void => {
  const clock = new AutoMovieFilmFrameClock().screenLayer;
  // Valid hold, loop, dark and exact end boundaries.
  assert.deepEqual(clock({ screenSecond: 2.0, trimStart: 1.5, trimEnd: 4.5, rate: 0.5, afterEnd: "hold" }), {
    active: true, dark: false, sourceSecond: 2.5,
  });
  assert.deepEqual(clock({ screenSecond: 10.0, trimStart: 1.5, trimEnd: 4.5, rate: 0.5, afterEnd: "hold" }), {
    active: true, dark: false, sourceSecond: 4.5,
  });
  assert.deepEqual(clock({ screenSecond: 2.0, trimStart: 1.0, trimEnd: 3.0, rate: 1.0, afterEnd: "loop" }), {
    active: true, dark: false, sourceSecond: 1.0,
  });
  assert.deepEqual(clock({ screenSecond: 2.0, trimStart: 0, trimEnd: 2.0, rate: 1.0, afterEnd: "dark" }), {
    active: false, dark: true, sourceSecond: null,
  });
  // Missing duration (no trimEnd, no sourceDuration) stays active at finite time.
  assert.deepEqual(clock({ screenSecond: 3.0, trimStart: 1.0, rate: 2.0, afterEnd: "loop" }), {
    active: true, dark: false, sourceSecond: 7.0,
  });
  // Invalid spans (trimEnd <= trimStart, rate <= 0, trimStart < 0).
  assert.deepEqual(clock({ screenSecond: 1.0, trimStart: 2.0, trimEnd: 2.0, rate: 1.0, afterEnd: "hold" }), {
    active: false, dark: true, sourceSecond: null,
  });
  assert.deepEqual(clock({ screenSecond: 1.0, trimStart: 0, rate: 0, afterEnd: "hold" }), {
    active: false, dark: true, sourceSecond: null,
  });
  assert.deepEqual(clock({ screenSecond: 1.0, trimStart: -1, rate: 1, afterEnd: "hold" }), {
    active: false, dark: true, sourceSecond: null,
  });
  // Finite overflow regression (2 * Number.MAX_VALUE): NEVER active NaN or Infinity!
  assert.deepEqual(clock({ screenSecond: Number.MAX_VALUE, trimStart: 0, trimEnd: 1, rate: 2, afterEnd: "loop" }), {
    active: false, dark: true, sourceSecond: null,
  });
  assert.deepEqual(clock({ screenSecond: Number.MAX_VALUE, trimStart: 0, rate: 2, afterEnd: "loop" }), {
    active: false, dark: true, sourceSecond: null,
  });
  assert.deepEqual(clock({ screenSecond: Number.MAX_VALUE, trimStart: 0, rate: 2, afterEnd: "hold" }), {
    active: false, dark: true, sourceSecond: null,
  });

  // Owner resolveShotScreenLayers preserves ordered findings alongside dark/null on overflow and invalid spans.
  const shots = new Map<string, resolveShotScreenLayers.IShotDeclaration>([
    ["target", { duration: 1, layers: [] }],
    ["host", {
      duration: 10,
      layers: [
        { kind: "shot", x: 0, y: 0, width: 0.5, height: 1, shot: "target", trimStart: 0, trimEnd: 1, rate: 2, afterEnd: "loop", pixels: 32 },
        { kind: "footage", x: 0.5, y: 0, width: 0.5, height: 1, source: { type: "decoded", asset: "clip.ppm" }, fps: 24, trimStart: 0, rate: 2, afterEnd: "loop" },
      ],
    }],
  ]);
  const overflowed = resolveShotScreenLayers({ shots, shotId: "host", screenSecond: Number.MAX_VALUE });
  assert.equal(overflowed.success, false);
  assert.equal(overflowed.findings.length, 2);
  assert.equal(overflowed.findings[0]!.path, "shots.host.layers[0]");
  assert.equal(overflowed.findings[1]!.path, "shots.host.layers[1]");
  assert.equal(overflowed.layers[0]!.dark, true);
  assert.equal(overflowed.layers[0]!.sourceSecond, null);
  assert.equal(overflowed.layers[1]!.dark, true);
  assert.equal(overflowed.layers[1]!.sourceSecond, null);

  // Derived overflow in mirrorPicturePoint: huge finite 1e200 vectors & overflow distances reject cleanly without NaN.
  const overflowMirror = mirrorPicturePoint(
    {
      camera: { position: { x: 0, y: 0, z: Number.MAX_VALUE }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      projection: { left: -0.5, right: 0.5, bottom: -0.5, top: 0.5, near: 0.1, far: 100 },
    },
    {
      center: { x: 0, y: 0, z: -Number.MAX_VALUE },
      normal: { x: 0, y: 0, z: 1e200 },
      right: { x: 1e200, y: 0, z: 0 },
      up: { x: 0, y: 1e200, z: 0 },
      width: 2,
      height: 2,
    },
    { x: 0, y: 0, z: 1 },
  );
  assert.equal(overflowMirror.visible, false);
  assert.equal(overflowMirror.reason, "camera-behind-mirror");
});

test("prepareRidingPlaces consumes Geometry resolvePartSpace port-folded restOffset with zero shift at rest and rigid motion across N/2N instants (#8811)", (): void => {
  const decl = {
    type: "environment" as const,
    id: "shaft",
    entries: [],
    space: {
      type: "space" as const,
      id: "root",
      places: [
        {
          name: "car",
          frame: { xyz: [2, 1, 3] as [number, number, number], xyzw: [0, 0, 0, 1] as [number, number, number, number] },
          use: {
            part: {
              type: "leaf" as const,
              element: {
                shape: { type: "box" as const, width: 2, height: 2, depth: 2 },
                weight: { type: "measured" as const, kg: 200 },
                color: "#808080",
                roughness: 0.5,
              },
              ports: {
                mount: {
                  frame: {
                    xyz: [1.5, 0.5, -0.25] as [number, number, number],
                    xyzw: [0, 0, 0, 1] as [number, number, number, number],
                  },
                  accepts: "both" as const,
                },
              },
            },
          },
        },
      ],
      children: [
        {
          name: "cabin",
          space: {
            type: "space" as const,
            id: "cabin-space",
            places: [],
          },
          frame: {
            xyz: [3.5, 1.5, 2.75] as [number, number, number],
            xyzw: [0, 0, 0, 1] as [number, number, number, number],
          },
          ride: { part: ["car"] as [string, ...string[]], port: "mount" },
        },
      ],
    },
  };
  const restStage = {
    id: "shaft",
    key: "k-shaft",
    placements: [
      {
        id: "cabin/lamp",
        entryId: "cabin",
        path: ["cabin", "lamp"] as readonly [string, ...string[]],
        iterations: [],
        frame: { position: { x: 4.5, y: 2.5, z: 2.75 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        model: null,
        bounds: null,
        anchored: false,
        anchoredParts: [],
      },
      {
        id: "outside/bench",
        entryId: "outside",
        path: ["outside", "bench"] as readonly [string, ...string[]],
        iterations: [],
        frame: { position: { x: 10, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        model: null,
        bounds: null,
        anchored: true,
        anchoredParts: [],
      },
    ],
    spaces: [
      {
        id: "cabin",
        path: ["cabin"] as readonly [string, ...string[]],
        surfaces: [],
        frame: { position: { x: 3.5, y: 1.5, z: 2.75 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
    ],
  };

  const prepared = prepareRidingPlaces(decl, restStage);
  assert.ok(prepared !== null);
  assert.deepEqual(prepared.findings, []);
  assert.equal(prepared.ridingCount, 1);
  assert.equal(prepared.ownsAnchor(["cabin", "cam"]), true);
  assert.equal(prepared.ownsAnchor(["outside", "cam"]), false);

  // 1. Stationary nonzero translated port at rest: ZERO shift, reuses exact restStage object!
  const atRest = prepared.poseAt(
    [
      {
        placement: { path: ["car"], iterations: [] },
        root: { position: { x: 2, y: 1, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        carried: (site) =>
          site.id === "mount"
            ? { position: { x: 3.5, y: 1.5, z: 2.75 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }
            : null,
      },
    ],
    restStage,
  );
  assert.equal(atRest.stage, restStage);
  assert.equal(atRest.deltas, null);

  // 2. Carrier moves up +5 m along Y: riding placement and riding camera anchor move +5 m rigidly,
  //    while outside/bench stays completely fixed!
  const moved = prepared.poseAt(
    [
      {
        placement: { path: ["car"], iterations: [] },
        root: { position: { x: 2, y: 6, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        carried: (site) =>
          site.id === "mount"
            ? { position: { x: 3.5, y: 6.5, z: 2.75 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }
            : null,
      },
    ],
    restStage,
  );
  assert.ok(moved.stage !== null && moved.deltas !== null);
  assert.deepEqual(moved.stage.placements[0]!.frame.position, { x: 4.5, y: 7.5, z: 2.75 });
  assert.deepEqual(moved.stage.placements[1]!.frame.position, { x: 10, y: 0, z: 0 });
  const posedCamAnchor = prepared.transformAnchor(
    ["cabin", "cam"],
    { position: { x: 3.5, y: 2.0, z: 2.75 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    moved.deltas,
  );
  assert.deepEqual(posedCamAnchor.position, { x: 3.5, y: 7.0, z: 2.75 });
  assert.deepEqual(moved.placementDeltas["cabin/lamp"]?.position, { x: 0, y: 5, z: 0 });
  assert.equal(moved.placementDeltas["outside/bench"], undefined);
});

test("prepareRidingPlaces composes 3-level nested riding places with rotations, nonzero port/offset, simultaneous parent+child motion, replaced inner exclusion and return to rest (#8811)", (): void => {
  const halfPiY = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
  const makePartUse = (portXyz?: [number, number, number]) => ({
    part: {
      type: "leaf" as const,
      element: {
        shape: { type: "box" as const, width: 1, height: 1, depth: 1 },
        weight: { type: "measured" as const, kg: 100 },
        color: "#808080",
        roughness: 0.5,
      },
      ports: portXyz
        ? {
            mount: {
              frame: {
                xyz: portXyz,
                xyzw: [0, 0, 0, 1] as [number, number, number, number],
              },
              accepts: "both" as const,
            },
          }
        : {},
    },
  });

  // 3 nested levels:
  // Level 1: ship (carrier "hull" at x=10, port "mount" at local +1 X -> carrier world x=11, ship frame x=12 -> restOffset +1 X)
  // Level 2: ship/deck (carrier "ship/elevator" at x=20, deck frame x=21 -> restOffset +1 X)
  // Level 3: ship/deck/crate (carrier "ship/deck/pallet" at x=30, crate frame x=30 -> restOffset 0)
  const decl = {
    type: "environment" as const,
    id: "vessel",
    entries: [],
    space: {
      type: "space" as const,
      id: "root",
      places: [
        {
          name: "hull",
          use: makePartUse([1, 0, 0]),
          frame: { xyz: [10, 0, 0] as [number, number, number], xyzw: [0, 0, 0, 1] as [number, number, number, number] },
        },
      ],
      children: [
        {
          name: "ship",
          frame: { xyz: [12, 0, 0] as [number, number, number], xyzw: [0, 0, 0, 1] as [number, number, number, number] },
          ride: { part: ["hull"] as [string, ...string[]], port: "mount" },
          space: {
            type: "space" as const,
            id: "ship-space",
            places: [
              {
                name: "elevator",
                use: makePartUse(),
                // Local (8, 0, 0) inside ship(12, 0, 0) -> world (20, 0, 0).
                frame: { xyz: [8, 0, 0] as [number, number, number], xyzw: [0, 0, 0, 1] as [number, number, number, number] },
              },
            ],
            children: [
              {
                name: "deck",
                // Local (9, 0, 0) inside ship(12, 0, 0) -> world (21, 0, 0), restOffset = +1 X from elevator(20).
                frame: { xyz: [9, 0, 0] as [number, number, number], xyzw: [0, 0, 0, 1] as [number, number, number, number] },
                ride: { part: ["elevator"] as [string, ...string[]] },
                space: {
                  type: "space" as const,
                  id: "deck-space",
                  places: [
                    {
                      name: "pallet",
                      use: makePartUse(),
                      // Local (9, 0, 0) inside deck(21, 0, 0) -> world (30, 0, 0).
                      frame: { xyz: [9, 0, 0] as [number, number, number], xyzw: [0, 0, 0, 1] as [number, number, number, number] },
                    },
                  ],
                  children: [
                    {
                      name: "crate",
                      // Local (9, 0, 0) inside deck(21, 0, 0) -> world (30, 0, 0), restOffset = 0 from pallet(30).
                      frame: { xyz: [9, 0, 0] as [number, number, number], xyzw: [0, 0, 0, 1] as [number, number, number, number] },
                      ride: { part: ["pallet"] as [string, ...string[]] },
                      space: { type: "space" as const, id: "crate-space", places: [] },
                    },
                  ],
                },
              },
            ],
          },
        },
      ],
    },
  };

  const restStage = {
    id: "vessel",
    key: "k-vessel",
    placements: [
      {
        id: "ship/deck/crate/item",
        entryId: "crate",
        path: ["ship", "deck", "crate", "item"] as readonly [string, ...string[]],
        iterations: [],
        frame: { position: { x: 30, y: 2, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        model: null,
        bounds: null,
        anchored: false,
        anchoredParts: [],
      },
      {
        // Replaced inner body (carried by Compiler/Kinematics): must NOT be moved by prepareRidingPlaces!
        id: "ship/deck/crate/replaced-hero",
        entryId: "crate",
        path: ["ship", "deck", "crate", "replaced-hero"] as readonly [string, ...string[]],
        iterations: [],
        frame: { position: { x: 30, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        model: null,
        bounds: null,
        anchored: false,
        anchoredParts: [],
      },
    ],
    spaces: [],
  };

  const prepared = prepareRidingPlaces(
    decl as unknown as Parameters<typeof prepareRidingPlaces>[0],
    restStage,
    [["ship", "deck", "crate", "replaced-hero"]],
  );
  assert.ok(prepared !== null);
  assert.deepEqual(prepared.findings, []);
  assert.equal(prepared.ridingCount, 3);

  // 1. Move ONLY root carrier ("hull") by +5 X (port world moves 11 -> 16):
  //    Level 1, 2, AND 3 all move by EXACTLY +5 X (NOT +15 X!), while replaced inner body stays untouched!
  const rootMoved = prepared.poseAt(
    [
      {
        placement: { path: ["hull"], iterations: [] },
        root: { position: { x: 15, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        carried: (s) =>
          s.id === "mount"
            ? { position: { x: 16, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }
            : null,
      },
    ],
    restStage,
  );
  assert.ok(rootMoved.stage !== null && rootMoved.deltas !== null);
  assert.ok(Math.abs(rootMoved.stage.placements[0]!.frame.position.x - 35) < 1e-9);
  assert.ok(Math.abs(rootMoved.stage.placements[0]!.frame.position.y - 2) < 1e-9);
  // Replaced inner body excluded from placement delta application (zero double transform!).
  assert.deepEqual(rootMoved.stage.placements[1]!.frame.position, { x: 30, y: 1, z: 0 });
  assert.equal(rootMoved.placementDeltas["ship/deck/crate/replaced-hero"], undefined);
  assert.ok(Math.abs((rootMoved.placementDeltas["ship/deck/crate/item"]?.position.x ?? 0) - 5) < 1e-9);

  // 2. Simultaneous parent ("hull" moves +5 X) AND child ("ship/elevator" moves to world (25, 4, 0)):
  //    Even though ship has nonzero restOffset (+1 X), deck world = elevatorWorld(25,4,0) * restOffset(+1,0,0) = (26,4,0)
  //    (delta = (+5, +4, 0)), and unmoved level 3 crate/item moves by (+5, +4, 0) -> (35, 6, 0)!
  const bothMoved = prepared.poseAt(
    [
      {
        placement: { path: ["hull"], iterations: [] },
        root: { position: { x: 15, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        carried: (s) =>
          s.id === "mount"
            ? { position: { x: 16, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }
            : null,
      },
      {
        placement: { path: ["ship", "elevator"], iterations: [] },
        root: { position: { x: 25, y: 4, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        carried: () => null,
      },
    ],
    restStage,
  );
  assert.ok(bothMoved.stage !== null && bothMoved.deltas !== null);
  assert.ok(Math.abs(bothMoved.stage.placements[0]!.frame.position.x - 35) < 1e-9);
  assert.ok(Math.abs(bothMoved.stage.placements[0]!.frame.position.y - 6) < 1e-9);
  assert.ok(Math.abs(bothMoved.stage.placements[0]!.frame.position.z - 0) < 1e-9);

  // 3. Rotate root carrier +90° around Y (port stays at hull + local +1 X -> (10, 0, -1) with +90° Y):
  //    Rest item is at (30, 2, 0), which is +19 X ahead of port rest (11, 0, 0).
  //    Under +90° Y rotation around port (10, 0, -1), +19 X maps to -19 Z -> (10, 2, -20)!
  const rotated = prepared.poseAt(
    [
      {
        placement: { path: ["hull"], iterations: [] },
        root: { position: { x: 10, y: 0, z: 0 }, rotation: halfPiY },
        carried: (s) =>
          s.id === "mount"
            ? { position: { x: 10, y: 0, z: -1 }, rotation: halfPiY }
            : null,
      },
    ],
    restStage,
  );
  assert.ok(rotated.stage !== null && rotated.deltas !== null);
  assert.ok(Math.abs(rotated.stage.placements[0]!.frame.position.x - 10) < 1e-9);
  assert.ok(Math.abs(rotated.stage.placements[0]!.frame.position.y - 2) < 1e-9);
  assert.ok(Math.abs(rotated.stage.placements[0]!.frame.position.z - -20) < 1e-9);
  const rotatedAnchor = prepared.transformAnchor(
    ["ship", "deck", "crate", "cam"],
    { position: { x: 30, y: 2, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    rotated.deltas,
  );
  assert.ok(Math.abs(rotatedAnchor.position.x - 10) < 1e-9);
  assert.ok(Math.abs(rotatedAnchor.position.z - -20) < 1e-9);

  // 4. Return to rest -> exact restStage reused with deltas === null and empty placementDeltas!
  const returned = prepared.poseAt(
    [
      {
        placement: { path: ["hull"], iterations: [] },
        root: { position: { x: 10, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        carried: (s) =>
          s.id === "mount"
            ? { position: { x: 11, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }
            : null,
      },
    ],
    restStage,
  );
  assert.equal(returned.stage, restStage);
  assert.equal(returned.deltas, null);
  assert.deepEqual(returned.placementDeltas, {});
});
