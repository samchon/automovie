import { AutoMovieGeometryEnvironment, AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironmentLightSet,
  IAutoMovieFilmView,
  IAutoMovieMaterial,
  IAutoMoviePracticalSurfaceTrack,
  IAutoMovieRigidTransform,
  IAutoMovieSurfaceGraphicLayerFootage,
  IAutoMovieSurfaceGraphicLayerShot,
  IAutoMovieSurfaceGraphicTrack,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieFilmFrameClock } from "../../operations/AutoMovieFilmFrameClock";
import { AutoMovieFilmOperations } from "../../operations/AutoMovieFilmOperations";
import { AutoMovieFilmPresentation } from "../../services/AutoMovieFilmPresentation";
import { mirrorPicturePoint } from "../camera/mirrorPicturePoint";
import { prepareCarriedLights } from "../lighting/prepareCarriedLights";
import { prepareFlames } from "../lighting/prepareFlames";
import { prepareProductionSoundSampler } from "../sound-planning/prepareProductionSoundSampler";
import { postMotion } from "../test/staged/postMotion";
import { practicalMaterials } from "./practicalMaterials";
import { prepareCrossingRoute } from "./prepareCrossingRoute";
import { preparePlacePopulation } from "./preparePlacePopulation";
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
const playbackMotion = {
  ...postMotion({ x: 0, y: 0, z: -4 }, { x: 0, y: 0, z: 0 }),
  interval: { start: 0, end: 10 },
};
function makePlaybackShot(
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
  shots: readonly ReturnType<typeof makePlaybackShot>[],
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
      compile: () => ({ success: true, value: { motion: playbackMotion, report: { statements: [] } } }),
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

function guardRoomPlayback() {
  const guardShot = makePlaybackShot("guard-room", [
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
  const corridorShot = makePlaybackShot("corridor", [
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
  return { installed, prepared };
}

function cyclicPlayback() {
  const cycleA = makePlaybackShot("a", [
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
  const cycleB = makePlaybackShot("b", [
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
  return installWithShots([cycleA, cycleB], [{ id: "p-a", shotId: "a", duration: 5 }]);
}

test("public film playback resolves shot and footage screen clocks", (): void => {
  const { prepared } = guardRoomPlayback();
  const sample = prepared.value.read(0.5);
  assert.ok(sample.success && sample.value.picture.type === "play");
  const sl = sample.value.picture.view.surfaceGraphics[0]!.screenLayers!;
  assert.equal(sl[0]!.sourceSecond, 1.75);
  assert.equal(sl[3]!.frameIndex, 1);
  assert.equal(sl[3]!.dark, false);

  // At t = 2.0: Film publish() preserves the drawable view (success: true) while surfacing
  // the missing footage frame as a severity:"error" finding in warnings, alongside exact clocks
  // for shot 0 (2.5), shot 1 loop (1.0) and shot 2 dark (dark: true, sourceSecond: null).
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

  // At t = 8.0, hold past trimEnd 4.5 holds shot 0 at 4.5.
  const at8 = prepared.value.read(8.0);
  assert.ok(at8.success && at8.value.picture.type === "play");
  assert.equal(at8.value.picture.view.surfaceGraphics[0]!.screenLayers![0]!.sourceSecond, 4.5);
});

test("playback reads no shot members at N and 2N samples", (): void => {
  const { installed, prepared } = guardRoomPlayback();
  for (const readsCount of [8, 16]) {
    installed.resetShotMemberReads();
    for (let k: number = 0; k < readsCount; ++k) {
      const sample: ReturnType<typeof prepared.value.read> = prepared.value.read(0.5);
      assert.ok(sample.success && sample.value.picture.type === "play");
      const sl: readonly IAutoMovieFilmView.IScreenLayer[] =
        sample.value.picture.view.surfaceGraphics[0]!.screenLayers!;
      assert.equal(sl[0]!.sourceSecond, 1.75);
      assert.equal(sl[3]!.frameIndex, 1);
      assert.equal(sl[3]!.dark, false);
    }
    assert.equal(installed.shotMemberReads, 0);
  }
});

test("an indirect shot cycle is refused once and keeps the sibling surface drawable", (): void => {
  const cyclic = cyclicPlayback();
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

test("Film screen clock resolves hold, loop, dark, missing duration and invalid spans", (): void => {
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
});

test("Film screen clock refuses finite overflow at 2*MAX_VALUE", (): void => {
  const clock = new AutoMovieFilmFrameClock().screenLayer;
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
});

test("resolveShotScreenLayers preserves ordered findings for overflow and invalid spans", (): void => {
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
});

test("mirrorPicturePoint rejects derived overflow without NaN", (): void => {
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
test("riding cameras and lamps distinguish a literal slash from a nested place", () => {
  const frame = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
  const root = (x: number) => ({ position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } });
  const car = {
    name: "car", frame, use: { part: {
      type: "leaf", ports: {}, element: { shape: { type: "box", width: 1, height: 1, depth: 1 },
        color: "#888888", roughness: 0.5, weight: { type: "measured", kg: 1 } },
    } },
  } as const;
  const cabin = {
    name: "deck", frame, ride: { part: ["car"] }, space: { type: "space", id: "cabin", places: [] },
  } as const;
  const declaration = {
    type: "environment", id: "yard", entries: [], space: {
      type: "space", id: "root", places: [{ ...car, name: "bay/car" }],
      children: [
        { ...cabin, name: "bay/deck", ride: { part: ["bay/car"] } },
        { name: "bay", frame, space: { type: "space", id: "bay", places: [car], children: [cabin] } },
      ],
    },
  } as const;
  const lamp = (id: string, path: readonly [string, ...string[]]) => ({
    id, entryId: id, path, iterations: [], frame: root(1), model: null, bounds: null, anchored: false, anchoredParts: [],
  });
  const stage = {
    id: "yard", key: "yard", spaces: [],
    placements: [lamp("outside", ["bay/deck", "lamp"]), lamp("inside", ["bay", "deck", "lamp"])],
  };
  const view = prepareRidingPlaces(declaration, stage);
  assert.ok(view);
  assert.deepEqual(view.findings, []);
  assert.equal(view.ridingCount, 2);
  const move = (path: readonly [string, ...string[]], x: number) =>
    ({ placement: { path, iterations: [] }, root: root(x), carried: () => null });
  const outer = move(["bay/car"], 3);
  const inner = move(["bay", "car"], 7);
  for (const moved of [[inner, outer], [outer, inner]]) {
    const shot = view.poseAt(moved, stage);
    assert.deepEqual(shot.stage?.placements.map(({ frame }) => frame.position.x), [4, 8]);
    assert.deepEqual(shot.table.transformFrame(["bay/deck", "camera"], root(1)), root(4));
    assert.deepEqual(shot.table.transformFrame(["bay", "deck", "camera"], root(1)), root(8));
    assert.deepEqual(shot.table.portFrame("bay%2Fdeck/exit", root(1)), root(4));
    assert.deepEqual(shot.table.portFrame("bay/deck/exit", root(1)), root(8));
  }
  const replaced = prepareRidingPlaces(declaration, stage, [["bay/deck", "lamp"]]);
  assert.deepEqual(replaced?.poseAt([outer, inner], stage).stage?.placements.map(({ frame }) => frame.position.x), [1, 8]);
  assert.equal(view.poseAt([], stage).stage, stage);
});

test("prepareRidingPlaces consumes Geometry resolvePartSpace port-folded restOffset with zero shift at rest and rigid motion across N/2N instants", (): void => {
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

test("prepareRidingPlaces composes 3-level nested riding places with rotations, nonzero port/offset, simultaneous parent+child motion, replaced inner exclusion and return to rest", (): void => {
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

test("prepareRidingPlaces composes once per link on nested 5 deg off-axis turns, shares posed table across routes/ground/anchors/lights/flames, handles release and timed replacement exclusion", (): void => {
  const rad5: number = (5 * Math.PI) / 180;
  // Off-axis unit vector (1, 2, -1) / sqrt(6) turned by 5 degrees.
  const axisNorm: number = Math.sqrt(6);
  const offAxis5 = {
    x: (1 / axisNorm) * Math.sin(rad5 / 2),
    y: (2 / axisNorm) * Math.sin(rad5 / 2),
    z: (-1 / axisNorm) * Math.sin(rad5 / 2),
    w: Math.cos(rad5 / 2),
  };
  // Pure Z-axis 5 degree roll for independent nested deck tilt control.
  const rollZ5 = {
    x: 0,
    y: 0,
    z: Math.sin(rad5 / 2),
    w: Math.cos(rad5 / 2),
  };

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

  const decl = {
    type: "environment" as const,
    id: "ship-offaxis",
    entries: [],
    space: {
      type: "space" as const,
      id: "root",
      places: [
        {
          name: "hull",
          use: makePartUse([1, 2, 0]),
          frame: {
            xyz: [10, 0, 0] as [number, number, number],
            xyzw: [0, 0, 0, 1] as [number, number, number, number],
          },
        },
      ],
      children: [
        {
          name: "ship",
          frame: {
            xyz: [12, 2, 0] as [number, number, number],
            xyzw: [0, 0, 0, 1] as [number, number, number, number],
          },
          ride: { part: ["hull"] as [string, ...string[]], port: "mount" },
          space: {
            type: "space" as const,
            id: "ship-space",
            places: [
              {
                name: "elevator",
                use: makePartUse(),
                frame: {
                  xyz: [8, 0, 0] as [number, number, number],
                  xyzw: [0, 0, 0, 1] as [number, number, number, number],
                },
              },
            ],
            children: [
              {
                name: "deck",
                frame: {
                  xyz: [8, 0, 0] as [number, number, number],
                  xyzw: [0, 0, 0, 1] as [number, number, number, number],
                },
                ride: { part: ["elevator"] as [string, ...string[]] },
                space: { type: "space" as const, id: "deck-space", places: [] },
              },
            ],
          },
        },
      ],
    },
  };

  const restStage = {
    id: "ship-offaxis",
    key: "k-ship-offaxis",
    placements: [
      {
        id: "ship/deck/lamp",
        entryId: "deck",
        path: ["ship", "deck", "lamp"] as readonly [string, ...string[]],
        iterations: [],
        frame: {
          position: { x: 22, y: 2, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        model: null,
        bounds: null,
        anchored: false,
        anchoredParts: [],
      },
      {
        id: "ship/deck/candle",
        entryId: "deck",
        path: ["ship", "deck", "candle"] as readonly [string, ...string[]],
        iterations: [],
        frame: {
          position: { x: 20, y: 2, z: 1 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        model: null,
        bounds: null,
        anchored: false,
        anchoredParts: [],
      },
      {
        // Timed replacement: rides before `from`, excluded once live in `moved`!
        id: "ship/deck/cargo",
        entryId: "deck",
        path: ["ship", "deck", "cargo"] as readonly [string, ...string[]],
        iterations: [],
        frame: {
          position: { x: 21, y: 2, z: -1 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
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
  );
  assert.ok(prepared !== null);
  assert.equal(prepared.ridingCount, 2);

  // Rotate hull 5 deg around off-axis u=(1,2,-1)/sqrt(6) at hull origin (10,0,0):
  // Port mount at rest local (1,2,0) moves to hullRoot * localPort.
  const hullRoot: IAutoMovieRigidTransform = {
    position: { x: 10, y: 0, z: 0 },
    rotation: offAxis5,
  };
  const portWorld: IAutoMovieRigidTransform =
    AutoMovieGeometryRigidTransform.prepareCompose(hullRoot)({
      position: { x: 1, y: 2, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    });

  // Count carrier reads on the input boundary: must be read ONCE per staged carrier per instant.
  let hullCarriedReads: number = 0;
  const movedOffAxis = [
    {
      placement: { path: ["hull"] as readonly [string, ...string[]], iterations: [] },
      root: hullRoot,
      carried: (s: { readonly id: string }) => {
        if (s.id === "mount") {
          ++hullCarriedReads;
          return portWorld;
        }
        return null;
      },
    },
  ];

  // 1) Single composition per instant, shared posed table across placements, anchors, routes, ground, lights, flames!
  const posed = prepared.poseAt(movedOffAxis, restStage);
  assert.equal(hullCarriedReads, 1, "staged carrier port read exactly once per instant");
  assert.ok(posed.stage !== null && posed.table.deltas !== null);

  // Independent closed-form expectation:
  // Rest port world was (11,2,0) -> delta = portWorld * inverse((11,2,0), I).
  const expectedDelta = AutoMovieGeometryRigidTransform.prepareCompose(portWorld)(
    AutoMovieGeometryRigidTransform.inverse({
      position: { x: 11, y: 2, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    }),
  );
  const expectedLamp = AutoMovieGeometryRigidTransform.prepareCompose(
    expectedDelta,
  )(restStage.placements[0]!.frame);
  const expectedCandle = AutoMovieGeometryRigidTransform.prepareCompose(
    expectedDelta,
  )(restStage.placements[1]!.frame);
  const actualLamp = posed.stage.placements[0]!.frame;
  const actualCandle = posed.stage.placements[1]!.frame;
  assert.ok(Math.abs(actualLamp.position.x - expectedLamp.position.x) < 1e-12);
  assert.ok(Math.abs(actualLamp.position.y - expectedLamp.position.y) < 1e-12);
  assert.ok(Math.abs(actualLamp.position.z - expectedLamp.position.z) < 1e-12);
  assert.ok(Math.abs(actualCandle.position.x - expectedCandle.position.x) < 1e-12);
  assert.ok(Math.abs(actualCandle.position.y - expectedCandle.position.y) < 1e-12);
  assert.ok(Math.abs(actualCandle.position.z - expectedCandle.position.z) < 1e-12);
  // Exact interior distance conservation under 5 deg off-axis rigid turn.
  const restDist = Math.hypot(22 - 20, 2 - 2, 0 - 1);
  const posedDist = Math.hypot(
    actualLamp.position.x - actualCandle.position.x,
    actualLamp.position.y - actualCandle.position.y,
    actualLamp.position.z - actualCandle.position.z,
  );
  assert.ok(Math.abs(posedDist - restDist) < 1e-12);

  // 2) Lights consumer shares posed.table -> lamp practical light moves with deck, zero extra carrier reads!
  const lampLighting: IAutoMovieEnvironmentLightSet = {
    id: "deck-lights",
    image: null,
    lights: [
      {
        light: {
          id: "lamp-bulb",
          type: "point",
          color: { r: 1, g: 0.9, b: 0.8, a: 1, hex: null },
          intensity: 100,
          transform: {
            translation: { x: 22, y: 2, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
          range: 10,
          castShadow: false,
        },
        practical: {
          entryId: "ship/deck/lamp",
          partId: "bulb",
          materialId: "emissive",
          affordanceId: "socket",
          frame: {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
        channels: [],
      },
    ],
  };
  const carryLights = prepareCarriedLights([], restStage.placements);
  const posedLighting = carryLights(lampLighting, movedOffAxis, posed.table);
  assert.ok(posedLighting !== null);
  assert.ok(
    Math.abs(
      posedLighting.lights[0]!.light.transform.translation.x -
        expectedLamp.position.x,
    ) < 1e-12,
  );
  assert.ok(
    Math.abs(
      posedLighting.lights[0]!.light.transform.translation.y -
        expectedLamp.position.y,
    ) < 1e-12,
  );
  assert.ok(
    Math.abs(
      posedLighting.lights[0]!.light.transform.translation.z -
        expectedLamp.position.z,
    ) < 1e-12,
  );

  // 3) Flame consumer shares posed.table -> rising flame keeps world vertical orientation on tilted deck!
  const candleDraw: IAutoMovieCompilerEnvironment.IDraw = {
    placement: "ship/deck/candle",
    model: {
      id: "candle",
      name: null,
      origin: "generated",
      asset: null,
      body: null,
      parts: [],
      materials: [],
      affordances: [
        {
          id: "wick",
          width: 0.02,
          depth: 0.02,
          extent: null,
          frame: {
            translation: { x: 0, y: 0.1, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
        },
      ],
    },
  };
  const burn = prepareFlames(
    [
      {
        id: "candle-flame",
        node: "ship/deck/candle",
        emitter: "wick",
        seed: 1,
        size: { radius: 0.01, height: 0.08 },
        emission: {
          color: { r: 1, g: 0.6, b: 0.2, a: 1, hex: null },
          luminance: 1000,
        },
      },
    ],
    [candleDraw],
    restStage.placements,
    null,
  );
  const restFire = burn(0, undefined, [], null);
  const tiltedFire = burn(0, undefined, movedOffAxis, posed.table);
  // Tilted deck flame local rotation compensates the 5 deg off-axis tilt so flame rises along world +Y!
  const worldFlameUp = AutoMovieGeometryRigidTransform.prepareDirection({
    position: { x: 0, y: 0, z: 0 },
    rotation: actualCandle.rotation,
  })(
    AutoMovieGeometryRigidTransform.prepareDirection({
      position: { x: 0, y: 0, z: 0 },
      rotation: tiltedFire.flames[0]!.frame.rotation,
    })({ x: 0, y: 1, z: 0 }),
  );
  assert.ok(Math.abs(worldFlameUp.x) < 1e-9);
  assert.ok(Math.abs(worldFlameUp.y - 1) < 1e-9);
  assert.ok(Math.abs(worldFlameUp.z) < 1e-9);
  assert.notDeepEqual(
    tiltedFire.flames[0]!.frame.rotation,
    restFire.flames[0]!.frame.rotation,
  );

  // 4) Ground & anchor population consumer shares posed.table on 5 deg tilted deck!
  const deckRollTable = prepared.poseTableAt([
    {
      placement: { path: ["ship", "elevator"] as readonly [string, ...string[]], iterations: [] },
      root: { position: { x: 20, y: 2, z: 0 }, rotation: rollZ5 },
      carried: () => null,
    },
  ]);
  const pop = preparePlacePopulation({
    design: {
      type: "population",
      id: "deck-crew",
      seed: 7,
      count: 1,
      grounded: true,
      place: {
        environment: "ship-offaxis",
        sites: [["ship", "deck", "seat0"]],
        ground: true,
      },
    } as unknown as Parameters<typeof preparePlacePopulation>[0]["design"],
    second: 0,
    resolveAnchor: () => ({
      position: { x: 22, y: 2, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    }),
    sampleGround: () => ({ height: 2, normal: { x: 0, y: 1, z: 0 } }),
    ridingTable: deckRollTable,
  });
  assert.equal(pop.members.length, 1);
  // 2 m out along +X from elevator pivot (20,2,0) rotated +5 deg around Z -> y = 2 + 2*sin(5 deg), normal = (-sin 5 deg, cos 5 deg, 0)!
  assert.ok(Math.abs(pop.members[0]!.position.y - (2 + 2 * Math.sin(rad5))) < 1e-12);
  assert.ok(Math.abs(pop.members[0]!.groundNormal.x - -Math.sin(rad5)) < 1e-12);
  assert.ok(Math.abs(pop.members[0]!.groundNormal.y - Math.cos(rad5)) < 1e-12);

  // 5) Crossing route consumer shares posed.table ONCE per instant via `state.riding`!
  let tableLookups: number = 0;
  const crossing = prepareCrossingRoute({
    spaces: [
      {
        occurrenceId: "ship/deck",
        graph: {
          portals: [
            {
              id: "gangway",
              spaceId: "ship/deck",
              kind: "opening",
              frame: {
                position: { x: 20, y: 2, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
              width: 1.5,
              height: 2.2,
            },
          ],
          links: [],
        },
      },
      {
        occurrenceId: "pier",
        graph: {
          portals: [
            {
              id: "dock",
              spaceId: "pier",
              kind: "landing",
              frame: {
                position: { x: 20.4, y: 2, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
              width: 1.5,
              height: 2.2,
            },
          ],
          links: [],
        },
      },
    ],
    links: [
      {
        id: "board",
        fromOccurrence: "ship/deck",
        fromPortal: "gangway",
        toOccurrence: "pier",
        toPortal: "dock",
        reach: 1.0,
        direction: "both",
      },
    ],
  });
  const routeResult = crossing.cross({
    from: "ship/deck/gangway",
    to: "pier/dock",
    interval: { start: 0, end: 1 },
    stepSeconds: 1,
    state: {
      riding: {
        tableAt: () => {
          ++tableLookups;
          return deckRollTable;
        },
        restPortFrame: (occId, portalId) => {
          if (occId === "ship/deck" && portalId === "gangway") {
            return { position: { x: 20, y: 2, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
          }
          if (occId === "pier" && portalId === "dock") {
            return { position: { x: 20.4, y: 2, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
          }
          return undefined;
        },
      },
    },
  });
  assert.equal(routeResult.admitted, true);
  assert.equal(tableLookups, routeResult.instantsEvaluated);
  // Zero additional hull carrier reads across all downstream consumers!
  assert.equal(hullCarriedReads, 1);

  // 6) Release control: elevator released at rest world (20,2,0) while parent hull moves +5 X -> deck stays at rest (zero ghost carry!).
  const released = prepared.poseAt(
    [
      {
        placement: { path: ["hull"], iterations: [] },
        root: { position: { x: 15, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        carried: (s) =>
          s.id === "mount"
            ? { position: { x: 16, y: 2, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }
            : null,
      },
      {
        placement: { path: ["ship", "elevator"], iterations: [] },
        root: { position: { x: 20, y: 2, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        carried: () => null,
      },
    ],
    restStage,
  );
  assert.ok(released.stage !== null);
  assert.deepEqual(released.stage.placements[0]!.frame.position, { x: 22, y: 2, z: 0 });
  assert.equal(released.placementDeltas["ship/deck/lamp"], undefined);

  // 7) Timed `replaces.from` exclusion: cargo rides before takeover (absent from `moved`),
  //    then once live in `moved` is excluded from placement deltas (zero double-transform!).
  assert.ok(posed.placementDeltas["ship/deck/cargo"] !== undefined);
  const afterTakeover = prepared.poseAt(
    [
      ...movedOffAxis,
      {
        placement: { path: ["ship", "deck", "cargo"], iterations: [] },
        root: { position: { x: 30, y: 5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        carried: () => null,
      },
    ],
    restStage,
  );
  assert.ok(afterTakeover.stage !== null);
  assert.equal(afterTakeover.placementDeltas["ship/deck/cargo"], undefined);
  assert.deepEqual(afterTakeover.stage.placements[2]!.frame.position, { x: 21, y: 2, z: -1 });
  assert.ok(afterTakeover.placementDeltas["ship/deck/lamp"] !== undefined);

  // Removing the first placement must not change the identity of the one at the next index.
  const shortened = prepared.poseAt([
    ...movedOffAxis,
    { placement: { path: ["ship", "deck", "lamp"], iterations: [] }, root: hullRoot, carried: () => null },
  ], { ...restStage, placements: restStage.placements.slice(1) });
  assert.deepEqual(shortened.stage!.placements, posed.stage.placements.slice(1));
  const removed = prepared.poseAt(movedOffAxis, { ...restStage, placements: restStage.placements.slice(1) });
  assert.deepEqual(removed.stage!.placements, posed.stage.placements.slice(1));
  assert.equal(removed.placementDeltas["ship/deck/lamp"], undefined);
  assert.equal(removed.table.deltaForPlacement("ship/deck/lamp"), undefined);
  assert.deepEqual(removed.placementDeltas["ship/deck/cargo"], posed.placementDeltas["ship/deck/cargo"]);
  const restored = prepared.poseAt(movedOffAxis, restStage);
  assert.deepEqual(restored.placementDeltas, posed.placementDeltas);
  assert.deepEqual(restored.stage, posed.stage);
});

function pickupScenarios() {
  // Two ordinary crates on a fixed set: "crate" at (0, 0.5, -5) and sibling "sibling" at (4, 0.5, -5).
  // At pickup = 1 s (or shifted 1.5 s, or untimed), a staged body replaces "crate" and moves +3 m along +X to (3, 0.5, -5).
  // Before pickup: static "crate" stands in view.draws AND blocks camera clearance sweeps at (0, 0.5, -5).
  // At/after pickup: static "crate" leaves view.draws AND old camera obstacle clears, while staged body blocks at (3, 0.5, -5).
  // Sibling "sibling" stays unchanged in draws and obstacles on both sides!
  const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;
  const crateShape = {
    id: "crate-solid",
    entryId: "crate",
    frame: { position: { x: 0, y: 0.5, z: -5 }, rotation: IDENTITY },
    geometry: { kind: "box" as const, halfExtents: { x: 0.5, y: 0.5, z: 0.5 } },
    bounds: { min: { x: -0.5, y: 0, z: -5.5 }, max: { x: 0.5, y: 1, z: -4.5 } },
  };
  const siblingShape = {
    id: "sibling-solid",
    entryId: "sibling",
    frame: { position: { x: 4, y: 0.5, z: -5 }, rotation: IDENTITY },
    geometry: { kind: "box" as const, halfExtents: { x: 0.5, y: 0.5, z: 0.5 } },
    bounds: { min: { x: 3.5, y: 0, z: -5.5 }, max: { x: 4.5, y: 1, z: -4.5 } },
  };
  const placements = [
    {
      id: "crate",
      entryId: "crate",
      path: ["crate"] as readonly [string, ...string[]],
      iterations: [],
      frame: { position: { x: 0, y: 0.5, z: -5 }, rotation: IDENTITY },
      model: null,
      bounds: crateShape.bounds,
      anchored: false,
      anchoredParts: [],
    },
    {
      id: "sibling",
      entryId: "sibling",
      path: ["sibling"] as readonly [string, ...string[]],
      iterations: [],
      frame: { position: { x: 4, y: 0.5, z: -5 }, rotation: IDENTITY },
      model: null,
      bounds: siblingShape.bounds,
      anchored: false,
      anchoredParts: [],
    },
  ];
  const crateDraws: readonly IAutoMovieCompilerEnvironment.IDraw[] = [
    { placement: "crate", model: { id: "crate-model", name: null, origin: "generated", asset: null, body: null, parts: [], materials: [], affordances: [] } },
    { placement: "sibling", model: { id: "sibling-model", name: null, origin: "generated", asset: null, body: null, parts: [], materials: [], affordances: [] } },
  ];

  const runCrateScenario = (
    pickupAt: number | null, wall = false, pieceCount = 1,
    trim?: { start: number; duration: number; velocity: number },
  ) => {
    const replacement = wall ? ["panel"] : ["crate"];
    const baseMotion = postMotion({ x: 0, y: 0.5, z: -10 }, { x: 0, y: 0, z: 0 });
    const crateMotion = postMotion({ x: 3, y: 0.5, z: -5 }, { x: trim?.velocity ?? 0, y: 0, z: 0 });
    const crateInterval = { start: 0, end: 3 };
    const crateBody = {
      ...crateMotion.bodies[0]!,
      id: "moving-crate",
      ...(pickupAt === null ? {} : { pickup: pickupAt }),
      exists: [crateInterval],
      placements: [{ type: "free" as const, interval: crateInterval, place: 2, attitude: 3 }],
    };
    const motion = {
      ...baseMotion,
      interval: { start: 0, end: 3 },
      instants:
        pickupAt === null
          ? []
          : [{ statement: { path: ["unrelated", "pickup"], passes: [] }, second: 0 }],
      curves: [...baseMotion.curves, ...crateMotion.curves],
      orders: [{ interval: crateInterval, bodies: Int32Array.of(0, 1) }],
      bodies: [baseMotion.bodies[0]!, crateBody],
    };
    const members: readonly object[] = [
      { type: "environment", id: "crate-set", entries: wall ? [
        { type: "place", id: "hall", content: {
          type: "building", wallThickness: 0.2, slabThickness: 0.1, finish: { color: "#aaaaaa" },
          levels: [{ id: "ground", height: 3, rooms: [
            { id: "a", outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 4 } },
            { id: "b", outline: { type: "rectangle", x: 4, z: 0, width: 4, depth: 4 } },
          ], walls: [{ from: "a", to: "b", releases: [{
            id: "panel", densityKgPerM3: 2000,
            outline: [{ x: 1, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 2 }, { x: 1, y: 2 }],
          }, ...Array.from({ length: pieceCount - 1 }, (_, i) => {
            const x = (i + 4) / 16;
            return { id: "fixed-" + i, outline: [
              { x, y: 2.25 }, { x: x + 1 / 32, y: 2.25 }, { x: x + 1 / 32, y: 2.5 }, { x, y: 2.5 },
            ] };
          })] }] }],
        } },
        ...[2, 6].map((x) => ({ type: "place", id: "mark" + x, content: {
          type: "mass", height: 1, finish: { color: "#aaaaaa" },
          outline: { type: "rectangle", x, z: 2, width: 0.1, depth: 0.1 },
        } })),
      ] : [], sights: wall ? [{ id: "across", from: ["mark2"], to: ["mark6"], bound: "at-least", share: 0 }] : [] },
      {
        type: "staging",
        id: "stage",
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        bodies: [
          { id: "post", rig: { type: "rig", id: "post" } },
          {
            id: "moving-crate",
            rig: { type: "rig", id: "crate-rig" },
            replaces:
              pickupAt === null
                ? { path: replacement, iterations: [] }
                : { path: replacement, iterations: [], from: { type: "instant", id: "pickup" } },
          },
        ],
      },
      {
        type: "scene",
        id: "yard",
        name: null,
        environment: { type: "reference", target: "environment", id: "crate-set" },
        staging: { type: "reference", target: "staging", id: "stage" },
      },
      {
        type: "shot",
        id: "sh-crate",
        name: null,
        scene: { type: "reference", target: "scene", id: "yard" },
        source: { start: { type: "second", seconds: 0 }, end: { type: "second", seconds: 3 } },
        lens: { focalLength: 50, sensorWidth: 36, sensorHeight: 24, shiftX: 0, shiftY: 0, near: 0.1, far: 100 },
        focus: { type: "distance", metres: 5 },
        exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
        clearance: { type: "refuse", radius: 0.1 },
        solve: { type: "track" },
        lightSet: null,
        subjects: [{ id: "hero", frames: [{ type: "body", body: "post", frame: "base" }], hard: null, dead: null }],
        placement: {
          type: "fixed",
          frame: { position: { x: 0, y: 0.5, z: 0 }, rotation: IDENTITY },
        },
      },
      {
        type: "sequence",
        id: "edit",
        name: null,
        rate: { numerator: 24, denominator: 1 },
        entries: [
          {
            type: "play",
            id: "play-1",
            shot: { type: "reference", target: "shot", id: "sh-crate" },
            trim: { type: "seconds", start: trim?.start ?? 0, duration: trim?.duration ?? 3 },
            playbackRate: 1,
            transition: null,
            continuity: [],
          },
        ],
      },
    ];
    let builds = 0;
    const registry: IAutoMovieCompilerRegistry = { register: (d) => (c, k) => {
      if (d.name === "environment.elements") ++builds;
      return d.execute(c, k);
    } };
    const bind = AutoMovieFilmOperations.install(registry);
    const context = {
      digest: (value: unknown) => JSON.stringify(value),
      size: () => 0,
      index: () => [],
      member(target: string, id: string, scope: readonly IAutoMovieCompilerOwner[] = []) {
        const found = scope.length ? undefined : members.find((m) => (m as Record<string, unknown>).type === target && (m as Record<string, unknown>).id === id);
        return found ? { id, field: (name: string) => ({ value: (found as Record<string, unknown>)[name] }) } : undefined;
      },
      service<I, O>(_n: string, fn: (i: I) => O, i: I): O {
        return fn(i);
      },
    };
    const request: IAutoMovieCompilerRequest = {
      model: { product: () => ({ success: false, value: null, errors: [] }) } as unknown as IAutoMovieCompilerRequest["model"],
      environment: {
        compile: () => ({ success: true as const, value: { id: "crate-set", key: "k-crate", spaces: [], placements } }),
        display: () => ({ success: true as const, value: crateDraws }),
        instances: () => ({ success: true as const, value: [] }),
        lights: () => ({ success: true as const, value: { lights: [], image: null } }),
        lightSets: () => ({ success: true as const, value: [] }),
        collisionWorld: () => ({
          success: true as const,
          value: { key: "k-crate", anchored: [], movable: [crateShape, siblingShape] },
        }),
        anchor: () => ({ success: false as const, value: null, errors: [] }),
      } as unknown as IAutoMovieCompilerEnvironment,
      motion: {} as IAutoMovieCompilerRequest["motion"],
      staging: { compile: () => ({ success: true, value: { motion, report: { statements: [] } } }) } as unknown as IAutoMovieCompilerRequest["staging"],
      with: () => request,
      run: (_s, ev) => ev(context as never) as never,
    };
    let poses = 0;
    if (wall) {
      const real = AutoMovieGeometryEnvironment.install(registry)(request);
      const rest = real.compile("crate-set");
      assert.ok(rest.success, JSON.stringify(rest.success ? [] : rest.errors));
      const panel = rest.value.placements.find((p) => p.path.at(-1) === "panel")!;
      replacement.splice(0, replacement.length, ...panel.path);
      Object.assign(request, { environment: { ...real,
        compile: () => rest,
        pose(input: IAutoMovieCompilerEnvironment.IPose) {
          ++poses;
          return real.pose(input);
        },
      } });
    }
    const film = bind(request);
    const prod = film.prepare("edit");
    assert.ok(prod.success, JSON.stringify(prod.success ? [] : prod.errors));
    function closeProjectionReads(): void {
      const closed = () => assert.fail("retained playback requested a new environment projection");
      Object.assign(request.environment, { pose: closed, display: closed, instances: closed });
    }
    return { film, prod: prod.value, environment: request.environment, poses: () => poses,
      builds: () => builds, closeProjectionReads };
  };

  return runCrateScenario;
}

test("switches an ordinary crate at its timed pickup", (): void => {
  const runCrateScenario = pickupScenarios();
  // 1) Timed pickup at 1.0 s:
  //    - Before pickup (0.5 s & 1.0 s left): BOTH "crate" and "sibling" in view.draws; camera visibility to post at (0,0.5,-10) is BLOCKED by static "crate-solid"!
  //    - At/after pickup (1.0 s right & 1.5 s): "crate" DROPPED from view.draws, "sibling" RETAINED; old position (0,0.5,-5) is CLEAR of static "crate-solid"!
  const timed = runCrateScenario(1.0);
  const before = timed.prod.read(0.5);
  const cutLeft = timed.prod.present(1.0, "left");
  const cutRight = timed.prod.present(1.0, "right");
  const after = timed.prod.read(1.5);
  assert.ok(before.success && cutLeft.success && cutRight.success && after.success);
  assert.ok(before.value.picture.type === "play" && cutLeft.value.picture.type === "play" && cutRight.value.picture.type === "play" && after.value.picture.type === "play");
  assert.deepEqual(before.value.picture.view.draws.map((d) => d.placement), ["crate", "sibling"]);
  assert.deepEqual(cutLeft.value.picture.view.draws.map((d) => d.placement), ["crate", "sibling"]);
  assert.deepEqual(cutRight.value.picture.view.draws.map((d) => d.placement), ["sibling"]);
  assert.deepEqual(after.value.picture.view.draws.map((d) => d.placement), ["sibling"]);

  // Visibility sweep along (0,0.5,0) -> (0,0.5,-10) passes straight through old crate position (0,0.5,-5):
  // blocked BEFORE pickup (t=0.5), clear AFTER pickup (t=1.5)!
  const vis = timed.film.inspect({
    subject: { type: "current", sequenceId: "edit", entryId: "play-1" },
    interval: [0.5, 2.0],
    target: "hero",
    check: "visibility",
    grid: { origin: 0.5, rate: { numerator: 1, denominator: 1 } },
  });
  assert.ok(vis.success);
  assert.equal(vis.value.samples[0]!.result, "violated");
  assert.equal(vis.value.samples[0]!.blocker, "crate-solid");
  assert.equal(vis.value.samples[1]!.result, "passed");

  // 2) Shift pickup to 1.5 s: at t = 1.25 s static crate is still present; undo back to 1.0 s drops it again!
  const shifted = runCrateScenario(1.5);
  const shiftedAt125 = shifted.prod.read(1.25);
  assert.ok(shiftedAt125.success && shiftedAt125.value.picture.type === "play");
  assert.deepEqual(shiftedAt125.value.picture.view.draws.map((d) => d.placement), ["crate", "sibling"]);
  const undone = runCrateScenario(1.0);
  const undoneAt125 = undone.prod.read(1.25);
  assert.ok(undoneAt125.success && undoneAt125.value.picture.type === "play");
  assert.deepEqual(undoneAt125.value.picture.view.draws.map((d) => d.placement), ["sibling"]);

  // 3) Untimed replacement control: static "crate-solid" is absent from t = 0 onward while sibling stays!
  const untimed = runCrateScenario(null);
  const visUntimed = untimed.film.inspect({
    subject: { type: "current", sequenceId: "edit", entryId: "play-1" },
    interval: [0.5, 2.0],
    target: "hero",
    check: "visibility",
    grid: { origin: 0.5, rate: { numerator: 1, denominator: 1 } },
  });
  assert.ok(visUntimed.success);
  assert.equal(visUntimed.value.samples[0]!.result, "passed");
});

test("opens a staged wall for routes and sights at its solved pickup", () => {
  const runCrateScenario = pickupScenarios();
  const inspect = (run: ReturnType<typeof runCrateScenario>, time: number, side: "left" | "right") => {
    const result = run.prod.present(time, side);
    assert.ok(result.success && result.value.picture.type === "play", JSON.stringify(result.success ? [] : result.errors));
    const view = result.value.picture.view;
    const stage = view.environment!;
    const graph = run.environment.routeGraph(stage);
    const world = run.environment.collisionWorld(stage);
    const sights = run.environment.sights(stage);
    assert.ok(graph.success && world.success && sights.success);
    const panel = (id: string) => id.endsWith("/releases/panel");
    return {
      draws: view.draws.filter((draw) => panel(draw.placement)).length,
      obstacles: world.value.anchored.filter((shape) => panel(shape.entryId)).length,
      body: view.staged.sample.bodies[1]!.type,
      routes: graph.value.links.length,
      sight: sights.value[0]!.share,
      siblings: view.draws.filter((draw) => !panel(draw.placement)).map((draw) => draw.placement),
      key: stage.key,
    };
  };
  const wall = runCrateScenario(1, true);
  const initialBuilds = wall.builds();
  const closed = inspect(wall, 0.5, "right");
  const open = inspect(wall, 1, "right");
  assert.deepEqual(closed, { ...closed, draws: 1, obstacles: 1, body: "absent", routes: 0, sight: 0 });
  assert.deepEqual(open, { ...open, draws: 0, obstacles: 0, body: "present", routes: 2, sight: 1, siblings: closed.siblings });
  assert.notEqual(open.key, closed.key);
  for (const count of [8, 16]) {
    for (let i = 0; i < count; ++i) {
      assert.deepEqual(inspect(wall, 1, "left"), closed);
      assert.deepEqual(inspect(wall, 1 + i / count, "right"), open);
    }
    assert.ok(wall.poses() <= 1);
    assert.equal(wall.builds(), initialBuilds);
  }
  assert.deepEqual(inspect(runCrateScenario(1.5, true), 1.25, "right"), closed);
  assert.deepEqual(inspect(runCrateScenario(1, true), 1.25, "right"), open);
  assert.deepEqual(inspect(wall, 1.25, "right"), open);
  const env = wall.environment;
  const rest = env.compile("crate-set").value!;
  const panel = rest.placements.find((row) => row.release)!;
  assert.ok(panel.release && "boundary" in panel.release);
  assert.equal(panel.release.massKg, 1600);
  const partial = env.pose({ environment: rest, released: ["missing", panel.id, "also-missing"] });
  assert.ok(!partial.success && partial.value);
  assert.deepEqual(partial.errors.map((e) => e.segments), [["released", 0], ["released", 2]]);
  assert.equal(partial.value.key, open.key);
  assert.equal(env.pose({ environment: partial.value }).value!.key, closed.key);
  assert.equal(env.pose({ environment: partial.value, released: [panel.id] }).value!.key, open.key);
  assert.equal(env.routeGraph(rest).value!.links.length, 0);
  assert.equal(env.routeGraph(partial.value).value!.links.length, 2);
  const walk = {
    from: panel.release!.from, to: panel.release!.to!,
    body: {
      shapes: [{ id: "body", material: "", kind: "capsule" as const, radius: 0.2, halfLength: 0.65,
        transform: { position: { x: 0, y: 0.85, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }],
      contacts: [{ x: 0, z: 0 }], turning: { radius: 0, courses: [0] }, slope: 0.7, step: 0.3, gap: 0.1,
    },
  };
  assert.equal(env.linkRoute({ environment: rest, ...walk }).success, false);
  assert.ok(env.linkRoute({ environment: partial.value, ...walk }).success);
  assert.equal(wall.builds(), initialBuilds);
});

test("a pickup in 25 or 50 pieces compiles no other wall", () => {
  const run = pickupScenarios();
  for (const count of [25, 50]) {
    const wall = run(1, true, count);
    const rest = wall.environment.compile("crate-set").value!;
    const pieces = rest.placements.filter((p) => p.release);
    assert.equal(pieces.length, count);
    const prepared = wall.builds();
    assert.ok(prepared > 0);
    for (const second of [1, 0, 1.5, 0.5]) {
      const result = wall.prod.read(second);
      assert.ok(result.success && result.value.picture.type === "play");
      const after = result.value.picture.view.environment!.placements.filter((p) => p.release);
      assert.deepEqual(after, second < 1 ? pieces : pieces.filter((p) => p.path.at(-1) !== "panel"));
    }
    assert.equal(wall.builds() - prepared, 0);
    assert.ok(wall.poses() <= 1);
    const repeated = run(1, true, count);
    assert.ok(repeated.builds() > 0);
  }
});

test("reports invalid graphic numbers in original key order while preserving the valid picture", () => {
  const first = graphic.keys[0]!;
  const keys = [first,
    { ...first, time: NaN },
    { time: 0.25, graphic: { ...first.graphic, emission: { kind: "emissive" as const, luminance: Infinity } } },
    { time: 0.5, graphic: { ...first.graphic, layers: [{
      kind: "image" as const, x: NaN, y: 0, width: 1, height: 1, asset: "cover.png", fit: "contain" as const,
    }] } },
  ];
  const read = surfaceGraphics({ surfaceGraphics: [{ ...graphic, keys }] }, draws, 1);
  assert.ok(!read.success);
  assert.deepEqual(read.errors.map((f) => [f.segments, f.reason]), [
    [["surfaceGraphics", 0, "keys", 1], "Invalid shot-local key time. The key is left out."],
    [["surfaceGraphics", 0, "keys", 2], "Invalid emissive luminance. The key is left out."],
    [["surfaceGraphics", 0, "keys", 3], "Layer outside the face. The key is left out."],
  ]);
  assert.deepEqual(read.value(0.75), [{ node: "reader", surface: "face", key: 0, graphic: first.graphic }]);
});

test("retains the released wall, crossing and moving sound source on the trimmed shutter sides", () => {
  const run = pickupScenarios();
  const open = (pickup: number, start: number) => {
    const result = run(pickup, true, 1, { start, duration: 1, velocity: 1 });
    result.closeProjectionReads();
    return result;
  };
  const original = open(1, 1);
  const shifted = open(2, 1);
  const undone = open(1, 1);
  // A release at the exclusive end must not even request an open pose.
  assert.equal(shifted.poses(), 0);
  for (const fixture of [original, shifted, undone, original]) {
    const released = fixture !== shifted;
    const { prod, environment } = fixture;
    const sampler = prepareProductionSoundSampler({
      production: prod, frameRate: { numerator: 24, denominator: 1 },
    });
    const builds = fixture.builds();
    for (const [time, shot] of [[1, 2], [-1, 1], [0.5, 1.5], [0, 1], [2, 2]] as const) {
      const layer = prod.layer("play-1", time);
      assert.ok(layer.success && layer.value);
      const view = layer.value.view;
      assert.equal(view.shotSecond, shot);
      assert.deepEqual(view.camera.position, { x: 0, y: 0.5, z: 0 });
      assert.equal(view.staged.sample.bodies[1]!.type, released ? "present" : "absent");
      assert.equal(view.draws.some((d) => d.placement.endsWith("/releases/panel")), !released);
      const stage = view.environment!;
      const graph = environment.routeGraph(stage);
      const sights = environment.sights(stage);
      assert.ok(graph.success && sights.success);
      assert.equal(sights.value[0]!.share, Number(released));
      assert.equal(graph.value.links.length, released ? 2 : 0);
      if (released) {
        const edge = graph.value.links[0]!;
        assert.notEqual(edge.from, edge.to);
        const route = AutoMovieFilmPresentation.prepareCrossingRoute({
          spaces: [{ occurrenceId: "hall", graph: graph.value }], links: [],
        }).cross({ from: "hall/" + edge.from, to: "hall/" + edge.to,
          interval: { start: 0, end: 1 }, stepSeconds: 0.5, state: {} });
        assert.ok(route.admitted);
        assert.deepEqual(route.route?.connectors, ["hall/" + edge.connectorId]);
        assert.equal(route.route?.maxLength, edge.length);
      }
    }
    for (const frame of [12, 0, 24, 6, 12]) {
      const body = sampler.bodyAt(["moving-crate"], frame);
      if (released && frame < 24)
        assert.deepEqual(body?.candidates[0]?.position, { x: 4 + frame / 24, y: 0.5, z: -5 });
      else assert.equal(body, null);
      assert.deepEqual(sampler.listenerAt(frame)?.position ?? null,
        frame < 24 ? { x: 0, y: 0.5, z: 0 } : null);
    }
    assert.equal(fixture.poses(), Number(released));
    assert.equal(fixture.builds(), builds);
  }
});
