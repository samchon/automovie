import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieFilmView,
  IAutoMovieShotRegion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieFilmOperations } from "../../operations/AutoMovieFilmOperations";
import { AutoMovieFilmCamera } from "../../services/AutoMovieFilmCamera";
import { frameInputs } from "../camera/frameInputs";
import { preparePair } from "../camera/preparePair";
import { prepareCameraPush } from "../reader/prepareCameraPush";
import { pairMotion } from "../test/staged/pairMotion";
import { postMotion } from "../test/staged/postMotion";
import { prepareTestScene } from "../test/staged/prepareTestScene";
import { inspectSample } from "./inspectSample";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Check a shot from the origin along -z, with 0.1 m kept free, that frames the base of a
 * post 4 m ahead, 0.5 m below its middle. A wall of the same form stands at a place, and
 * the environment may have a board.
 *
 * @param half Half of the picture's height at 1 m. A wider shot has more.
 * @param frames The places of the post that are framed.
 * @param optics The camera and its lens, 50 mm with a pupil of 20 mm focused at the post by default.
 */
function inspect(wall: IAutoMovieVector3, check: Partial<IAutoMovieCompilerFilm.ICheck>,
  board?: IAutoMovieEnvironmentCollisionShape, half: number = 1,
  frames: IAutoMovieShotRegion["frames"] = [{ type: "body", body: "post", frame: "base" }],
  optics: Partial<Pick<IAutoMovieFilmView, "camera" | "focus" | "pupilDiameter">> = {},
  origin: "start" | "terminal" = "start",
): Pick<IAutoMovieCompilerFilm.ISample, "result" | "blocker" | "framed"> {
  const subjects: readonly IAutoMovieShotRegion[] = [{ id: "hero", hard: null, dead: null, frames }];
  const motion = pairMotion(postMotion({ x: 0, y: 0, z: -4 }, ORIGIN), postMotion(wall, ORIGIN), "wall");
  const staged: ReturnType<typeof prepareTestScene> = prepareTestScene(motion, { subjects, radius: 0.1,
    ...(board ? { world: { key: "set", anchored: [board], movable: [] } } : {}) });
  assert.ok(staged.success);
  const shot = { subjects, clearance: { type: "refuse", radius: 0.1 }, focus: { type: "distance", metres: 4 },
    placement: { type: "fixed" } };
  const { result, blocker, framed } = inspectSample(...([
    { target: "hero", ...check },
    { binding: { shot }, inputs: frameInputs(shot as unknown as Parameters<typeof frameInputs>[0]), pushes: [], pushAt: prepareCameraPush([]), staged: staged.value,
      read: () => ({ success: true, value: {
        camera: { position: ORIGIN, rotation: { ...ORIGIN, w: 1 } }, projection: { left: -half, right: half, bottom: -half, top: half, near: 1, far: 10 },
        staged: { motion, sample: staged.value.read(1) },
        focus: 4, lens: { focalLength: 50 }, settings: { circleOfConfusion: 0.03 }, pupilDiameter: 20, ...optics,
      } }) },
    { filmSecond: 1, productionSecond: null, origin: { type: origin } },
  ] as unknown as Parameters<typeof inspectSample>));
  return { result, blocker, ...(framed === undefined ? {} : { framed }) };
}

function inspectWithPushes(
  pushes: Parameters<typeof inspectSample>[1]["pushes"],
  filmSecond: number,
  type: "terminal" | "start",
  sides: string[],
  interleave = false,
): IAutoMovieCompilerFilm.ISample {
  const motion = postMotion({ x: 0, y: 0, z: -4 }, ORIGIN);
  const staged = prepareTestScene(motion, { subjects: [], radius: 0.1 });
  assert.ok(staged.success);
  const pushAt = prepareCameraPush(pushes);
  const reader = {
    binding: { shot: { subjects: [], clearance: { type: "refuse", radius: 0.1 } } },
    staged: staged.value,
    pushes,
    pushAt: interleave ? () => assert.fail("inspection repeated the placement lookup") : pushAt,
    read: (second: number, side: "left" | "right", receipt: { push?: ReturnType<typeof pushAt> }) => {
      const selected = pushAt(second, side);
      if (interleave) {
        receipt.push = selected;
        pushAt(0, "right");
      }
      sides.push(side);
      return { success: true, value: {
        camera: { position: ORIGIN, rotation: { ...ORIGIN, w: 1 } },
        staged: { motion, sample: staged.value.read(second) },
      } };
    },
  };
  return inspectSample(
    { target: "hero", check: "clearance" } as Parameters<typeof inspectSample>[0],
    reader as unknown as Parameters<typeof inspectSample>[1],
    { filmSecond, productionSecond: null, origin: { type } },
  );
}

test("a body of a staging hides what stands behind it, unless the author allows it", (): void => {
  // The line of sight to (0, -0.5, -4) passes the middle of a wall at half of the way.
  const between: IAutoMovieVector3 = { x: 0, y: -0.25, z: -2 };
  assert.deepEqual(inspect(between, { check: "visibility" }), { result: "violated", blocker: "wall/post" });
  assert.deepEqual(inspect({ ...between, x: 0.3 }, { check: "visibility" }), { result: "passed", blocker: null });
  const occlusions: IAutoMovieCompilerFilm.IOcclusion[] = [{ blocker: "wall/post", interval: [0, 2], reason: "It opens." }];
  assert.deepEqual(inspect(between, { check: "visibility", occlusions }), { result: "excepted", blocker: "wall/post" });
  assert.deepEqual(inspect(between, { check: "visibility", occlusions: [{ ...occlusions[0]!, interval: [0, 1] }] }),
    { result: "violated", blocker: "wall/post" });
});

test("pair placement ignores an obstruction while visibility reports it separately", (): void => {
  const projection: IAutoMovieFilmView.IProjection = { left: -1, right: 1, top: 1, bottom: -1, near: 1, far: 10 };
  const base: IAutoMovieVector3 = { x: 0, y: -0.5, z: -4 };
  const top: IAutoMovieVector3 = { x: 0, y: 0.5, z: -4 };
  const gate = preparePair(projection, {
    points: [{ x: 0.4, y: 0.5 }, { x: 0.6, y: 0.5 }],
    theta: 1, phi: 0, up: { x: 0, y: 0, z: 1 },
  });
  assert.ok(gate);
  const placement: Parameters<typeof AutoMovieFilmCamera.frame>[0] = {
    type: "pair", gate, projection, points: [[base], [top]],
  };
  const camera = AutoMovieFilmCamera.frame(placement);
  assert.ok(camera);
  const between: IAutoMovieVector3 = {
    x: (camera.position.x + base.x) / 2,
    y: (camera.position.y + base.y) / 2,
    z: (camera.position.z + base.z) / 2,
  };
  const obstructed = inspect(between, { check: "visibility" }, undefined, 1, undefined, { camera });
  assert.deepEqual([obstructed.result, obstructed.blocker], ["violated", "wall/post"]);
  const clear = inspect({ x: 3, y: 3, z: 3 }, { check: "visibility" }, undefined, 1, undefined, { camera });
  assert.deepEqual([clear.result, clear.blocker], ["passed", null]);
  const excepted = inspect(between, {
    check: "visibility",
    occlusions: [{ blocker: "wall/post", interval: [0, 2], reason: "It opens." }],
  }, undefined, 1, undefined, { camera });
  assert.deepEqual([excepted.result, excepted.blocker], ["excepted", "wall/post"]);
  assert.deepEqual(AutoMovieFilmCamera.frame(placement), camera);
});

test("a thing of the environment hides by its own id, but not what stands on it", (): void => {
  const away: IAutoMovieVector3 = { x: 3, y: 0, z: 0 };
  function board(y: number, z: number): IAutoMovieEnvironmentCollisionShape {
    const half: IAutoMovieVector3 = { x: 1, y: 0.05, z: 0.5 };
    return { id: "board", entryId: "board", partId: null, anchored: true, material: null,
      frame: { position: { x: 0, y, z }, rotation: { ...ORIGIN, w: 1 } },
      bounds: { min: { x: -1, y: y - 0.05, z: z - 0.5 }, max: { x: 1, y: y + 0.05, z: z + 0.5 } },
      geometry: { kind: "box", halfExtents: half } };
  }
  assert.deepEqual(inspect(away, { check: "visibility" }, board(-0.25, -2)), { result: "violated", blocker: "board" });
  // The base of the post, 0.5 m below the camera, stands on its upper face.
  assert.deepEqual(inspect(away, { check: "visibility" }, board(-0.55, -4)), { result: "passed", blocker: null });
  assert.deepEqual(inspect(away, { check: "visibility" }, board(-0.4, -4)), { result: "violated", blocker: "board" });
});

test("a body of a staging that enters the ball of the camera is named, and one beside it is not", (): void => {
  // The knob of 0.2 m and the ball of 0.1 m touch when their middles are 0.3 m apart.
  assert.deepEqual(inspect({ x: 0.29, y: 0, z: 0 }, { check: "clearance" }), { result: "violated", blocker: "wall/post" });
  assert.deepEqual(inspect({ x: 0.31, y: 0, z: 0 }, { check: "clearance" }), { result: "passed", blocker: null });
});

test("an error that counts as met passes in a wide shot and shows in a close one", (): void => {
  const away: IAutoMovieVector3 = { x: 3, y: 0, z: 0 };
  // The staging allows 5 mm. Half a pixel at 4 m is 7.4 mm in the wide shot and 3.7 mm in the close one.
  const check = { check: "accuracy", accuracy: { height: 1080, pixels: 0.5 } } as const;
  assert.equal(inspect(away, check, undefined, 2).result, "passed");
  assert.equal(inspect(away, check, undefined, 1).result, "violated");
  assert.equal(inspect(away, { check: "accuracy" }).result, "undecided");

  // A picture 2h m high at 1 m is 8h m high at 4 m, so half of its 1080 lines is 5 mm at h = 1.35.
  assert.equal(inspect(away, check, undefined, 1.351).result, "passed");
  assert.equal(inspect(away, check, undefined, 1.349).result, "violated");
  // Twice the lines, or half the pixels, asks for twice the picture.
  for (const accuracy of [{ height: 2160, pixels: 0.5 }, { height: 1080, pixels: 0.25 }]) {
    assert.equal(inspect(away, { check: "accuracy", accuracy }, undefined, 2.702).result, "passed");
    assert.equal(inspect(away, { check: "accuracy", accuracy }, undefined, 2.698).result, "violated");
  }
  // The same post 4 m behind the camera shows nothing.
  assert.equal(inspect(away, check, undefined, 1, undefined,
    { camera: { position: { x: 0, y: 0, z: -8 }, rotation: { ...ORIGIN, w: 1 } } }).result, "passed");
});

test("a region is in focus while its disc of blur stays within the circle of confusion", (): void => {
  const away: IAutoMovieVector3 = { x: 3, y: 0, z: 0 };
  const focused = (optics: Partial<Pick<IAutoMovieFilmView, "focus" | "pupilDiameter">>): string =>
    inspect(away, { check: "focus" }, undefined, undefined, undefined, optics).result;
  assert.equal(focused({}), "passed");
  // Focused at 3 m, the post at 4 m draws 20 · 50 / 2950 · (1 - 3 / 4) = 0.0847 mm, above 0.03 mm.
  assert.equal(focused({ focus: 3 }), "violated");
  assert.equal(focused({ focus: 6 }), "violated");
  // The disc shrinks with the pupil and meets 0.03 mm at 7.08 mm.
  assert.equal(focused({ focus: 3, pupilDiameter: 7.07 }), "passed");
  assert.equal(focused({ focus: 3, pupilDiameter: 7.09 }), "violated");
  // A lens of 50 mm cannot focus at 50 mm.
  assert.equal(focused({ focus: 0.05 }), "undecided");
});

test("a region of a staged body is found in the picture", (): void => {
  const away: IAutoMovieVector3 = { x: 3, y: 0, z: 0 };
  assert.deepEqual(inspect(away, { check: "framing" }), { result: "passed", blocker: null, framed: 1 });
  // At 1 m the base lies 0.125 m below the middle of the picture, and the flag at least 0.19 m beside it.
  assert.deepEqual(inspect(away, { check: "framing" }, undefined, 0.15,
    [{ type: "body", body: "post", frame: "base" }, { type: "body", body: "post", frame: "flag" }]), { result: "violated", blocker: null, framed: 0.5 });
  assert.equal(inspect(away, { check: "framing" }, undefined, 0.1).framed, 0);
});

test("framing, accuracy and exposure read only camera without invoking full scene read", (): void => {
  const subjects: readonly IAutoMovieShotRegion[] = [
    { id: "hero", hard: null, dead: null, frames: [{ type: "body", body: "post", frame: "base" }] },
  ];
  const motion = pairMotion(
    postMotion({ x: 0, y: 0, z: -4 }, ORIGIN),
    postMotion({ x: 3, y: 0, z: 0 }, ORIGIN),
    "wall",
  );
  const staged = prepareTestScene(motion, { subjects, radius: 0.1 });
  assert.ok(staged.success);
  const shot = {
    subjects,
    clearance: { type: "refuse", radius: 0.1 },
    focus: { type: "distance", metres: 4 },
    placement: { type: "fixed" },
  };
  let readCalls: number = 0;
  let cameraCalls: number = 0;
  const view = {
    camera: { position: ORIGIN, rotation: { ...ORIGIN, w: 1 } },
    projection: { left: -1, right: 1, bottom: -1, top: 1, near: 1, far: 10 },
    staged: { motion, sample: staged.value.read(1) },
    focus: 4,
    lens: { focalLength: 50 },
    settings: { circleOfConfusion: 0.03 },
    pupilDiameter: 20,
  };
  const reader = {
    binding: { shot },
    inputs: frameInputs(shot as unknown as Parameters<typeof frameInputs>[0]),
    pushes: [],
    pushAt: prepareCameraPush([]),
    staged: staged.value,
    camera: () => {
      ++cameraCalls;
      return { success: true, value: { camera: view.camera, projection: view.projection } };
    },
    read: () => {
      ++readCalls;
      return { success: true, value: view };
    },
  };
  const instant = { filmSecond: 1, productionSecond: null, origin: { type: "start" } } as const;
  const framing = inspectSample(
    { target: "hero", check: "framing" } as unknown as Parameters<typeof inspectSample>[0],
    reader as unknown as Parameters<typeof inspectSample>[1],
    instant,
  );
  const accuracy = inspectSample(
    { target: "hero", check: "accuracy", accuracy: { height: 1080, pixels: 0.5 } } as unknown as Parameters<typeof inspectSample>[0],
    reader as unknown as Parameters<typeof inspectSample>[1],
    instant,
  );
  const exposure = inspectSample(
    { target: "hero", check: "exposure" } as unknown as Parameters<typeof inspectSample>[0],
    reader as unknown as Parameters<typeof inspectSample>[1],
    instant,
  );
  assert.equal(framing.result, "passed");
  assert.equal(accuracy.result, "violated");
  assert.equal(exposure.result, "undecided");
  assert.equal(cameraCalls, 3);
  assert.equal(readCalls, 0);

  // Positive control: visibility requires full scene read.
  const visibility = inspectSample(
    { target: "hero", check: "visibility" } as unknown as Parameters<typeof inspectSample>[0],
    reader as unknown as Parameters<typeof inspectSample>[1],
    instant,
  );
  assert.equal(visibility.result, "passed");
  assert.equal(readCalls, 1);
});

test("Keep terminal camera sweeps on the same side as exact push placement", () => {
  const counts = [8, 16].map((size) => {
    let reads = 0;
    const pushes = Array.from({ length: size }, (_, i) => ({
      get second() { ++reads; return i / size; },
      position: null,
      sweep: { type: "clear" as const },
    }));
    const second = (size - 2) / size;
    const sides: string[] = [];
    const outcomes: IAutoMovieCompilerFilm.ISample[] = [];
    for (const type of ["terminal", "start"] as const) {
      const result = inspectWithPushes(pushes, second, type, sides);
      assert.equal(result.result, "passed");
      outcomes.push(result);
    }
    assert.deepEqual(sides, ["left", "right"]);
    assert.equal(outcomes[0]!.sweep, pushes[size - 3]!.sweep);
    assert.equal(outcomes[1]!.sweep, pushes[size - 2]!.sweep);
    const initial = reads;
    const pushAt = prepareCameraPush(pushes);
    const shift = Number.EPSILON / 2;
    for (const side of ["right", "left", "left", "right"] as const) {
      assert.equal(pushAt(second, side), pushes[size - (side === "left" ? 3 : 2)]);
      const previous = reads;
      pushAt(second, side);
      assert.equal(reads, previous);
      assert.equal(pushAt(second - shift, side), pushes[size - 3]);
      assert.equal(pushAt(second + shift, side), pushes[size - 2]);
    }
    assert.equal(pushAt(0, "left"), undefined);
    assert.equal(pushAt(0, "right"), pushes[0]);
    assert.equal(inspectWithPushes(pushes, 0, "terminal", sides).sweep?.type, "clear");
    return initial;
  });
  assert.ok(counts[0]! <= 8 && counts[1]! <= 10);
});

test("inspectSample gathers usable-sample warnings and null-read error causes once", (): void => {
  const motion = postMotion({ x: 0, y: 0, z: -4 }, ORIGIN);
  const subjects: readonly IAutoMovieShotRegion[] = [
    { id: "hero", hard: null, dead: null, frames: [{ type: "body", body: "post", frame: "base" }] },
  ];
  const staged = prepareTestScene(motion, { subjects, radius: 0.1 });
  assert.ok(staged.success);
  const shot = {
    subjects,
    clearance: { type: "refuse", radius: 0.1 },
    focus: { type: "distance", metres: 4 },
    placement: { type: "fixed" },
  };
  const instant = { filmSecond: 1, productionSecond: null, origin: { type: "start" as const } };
  const sampleWarning = {
    producer: "film.optics",
    domain: "compiler" as const,
    kind: "optics" as const,
    severity: "warning" as const,
    path: "$input.focus",
    segments: ["focus"],
    sources: [],
    iterations: [],
    value: -1,
    expected: "Positive focus depth",
    reason: "Focus clamped to near plane.",
    fix: "Adjust focus.",
  };
  const readError = {
    producer: "film.placement",
    domain: "compiler" as const,
    kind: "clearance" as const,
    severity: "error" as const,
    path: "$input.camera",
    segments: ["camera"],
    sources: [],
    iterations: [],
    value: 1,
    expected: "A valid camera",
    reason: "Camera placement unavailable at instant.",
    fix: "Inspect camera keyframes.",
  };
  const found = { errors: [] as typeof readError[], warnings: [] as typeof sampleWarning[] };
  const seen = new Set<string>();
  const warningReader = {
    binding: { shot },
    inputs: frameInputs(shot as unknown as Parameters<typeof frameInputs>[0]),
    pushes: [],
    pushAt: prepareCameraPush([]),
    staged: staged.value,
    read: () => ({
      success: true as const,
      value: {
        camera: { position: ORIGIN, rotation: { ...ORIGIN, w: 1 } },
        projection: { left: -1, right: 1, bottom: -1, top: 1, near: 1, far: 10 },
        staged: { motion, sample: staged.value.read(1) },
        focus: 4,
        lens: { focalLength: 50 },
        settings: { circleOfConfusion: 0.03 },
        pupilDiameter: 20,
      },
      warnings: [sampleWarning, { ...sampleWarning, iterations: [1] },
        { ...sampleWarning, causes: [readError] }, { ...sampleWarning, causes: [readError] }],
    }),
  };
  for (let i: number = 0; i < 2; ++i) {
    const ok = inspectSample(
      { target: "hero", check: "visibility" } as unknown as Parameters<typeof inspectSample>[0],
      warningReader as unknown as Parameters<typeof inspectSample>[1],
      instant,
      undefined,
      found as unknown as Parameters<typeof inspectSample>[4],
      seen,
    );
    assert.equal(ok.result, "passed");
  }
  assert.deepEqual(found.warnings, [sampleWarning, { ...sampleWarning, iterations: [1] },
    { ...sampleWarning, causes: [readError] }, { ...sampleWarning, causes: [readError] }]);
  assert.equal(found.warnings[0]!.reason, "Focus clamped to near plane.");

  const failingReader = {
    ...warningReader,
    read: () => ({ success: false as const, value: null, errors: [readError] }),
  };
  const refused = inspectSample(
    { target: "hero", check: "visibility" } as unknown as Parameters<typeof inspectSample>[0],
    failingReader as unknown as Parameters<typeof inspectSample>[1],
    instant,
    undefined,
    found as unknown as Parameters<typeof inspectSample>[4],
    seen,
  );
  assert.equal(refused.result, "undecided");
  assert.equal(found.errors.length, 1);
  assert.equal(found.errors[0]!.reason, "Camera placement unavailable at instant.");
});

test("sees a face in a mirror through public film.inspect framing and visibility", (): void => {
  const mirror: IAutoMovieCompilerFilm.IMirror = {
    center: { x: 0, y: 1.5, z: 0 },
    normal: { x: 0, y: 0, z: 1 },
    right: { x: 1, y: 0, z: 0 },
    up: { x: 0, y: 1, z: 0 },
    width: 4,
    height: 3,
    surfaceId: "mirror-glass",
  };
  const mirrorBoard: IAutoMovieEnvironmentCollisionShape = {
    id: "mirror-glass",
    entryId: "mirror-glass",
    partId: null,
    anchored: true,
    material: null,
    frame: { position: { x: 0, y: 1.5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    bounds: { min: { x: -2, y: 0, z: -0.05 }, max: { x: 2, y: 3, z: 0.05 } },
    geometry: { kind: "box", halfExtents: { x: 2, y: 1.5, z: 0.05 } },
  };
  const subjects: readonly IAutoMovieShotRegion[] = [
    { id: "face", hard: null, dead: null, frames: [{ type: "body", body: "post", frame: "base" }] },
  ];

  function buildMirrorFilm(
    facePos: IAutoMovieVector3,
    obstaclePos: IAutoMovieVector3,
  ) {
    // postMotion puts "base" at (pos.x, pos.y - 0.5, pos.z), so offset y by +0.5.
    const motion = pairMotion(
      postMotion({ x: facePos.x, y: facePos.y + 0.5, z: facePos.z }, ORIGIN),
      postMotion(obstaclePos, ORIGIN),
      "lamp",
    );
    const shot = {
      type: "shot" as const,
      id: "dressing-table",
      name: null,
      scene: { type: "reference" as const, target: "scene" as const, id: "room" },
      subjects,
      source: { start: { type: "second" as const, seconds: 0 }, end: { type: "second" as const, seconds: 2 } },
      placement: {
        type: "fixed" as const,
        frame: { position: { x: 0, y: 1.5, z: 5 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
      solve: { type: "continuous" as const },
      lens: { focalLength: 35, sensorWidth: 36, sensorHeight: 24, shiftX: 0, shiftY: 0, near: 0.1, far: 50 },
      focus: { type: "distance" as const, metres: 5 },
      exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
      clearance: { type: "refuse" as const, radius: 0.1 },
      lightSet: null,
    };
    const members = [
      { type: "environment", id: "env-room" },
      { type: "staging", id: "st-room", bodies: [], tolerance: { distance: 0.01, angle: 0.1, time: 0.001 } },
      {
        type: "scene",
        id: "room",
        name: null,
        staging: { type: "reference", target: "staging", id: "st-room" },
        environment: { type: "reference", target: "environment", id: "env-room" },
      },
      shot,
    ];
    let stagingCompileCalls: number = 0;
    const request: IAutoMovieCompilerRequest = {
      run: (_site: unknown, evaluate: (ctx: unknown) => unknown) =>
        evaluate({
          index: () => [],
          service: (_name: string, fn: (input: unknown) => unknown, input: unknown) =>
            fn(input),
          member(target: string, id: string, scope: readonly IAutoMovieCompilerOwner[] = []) {
            const hit = scope.length ? undefined : members.find((m) => m.type === target && m.id === id);
            return hit && {
              id: hit.id,
              field: (name: string) => ({ value: (hit as Record<string, unknown>)[name] }),
            };
          },
        }),
      with: (): IAutoMovieCompilerRequest => request,
      environment: {
        compile: () => ({ success: true, value: { placements: [] } }),
        display: () => ({ success: true, value: [] }),
        lights: () => ({ success: true, value: null }),
        lightSets: () => ({ success: true, value: [] }),
        collisionWorld: () => ({
          success: true,
          value: { key: "room", anchored: [mirrorBoard], movable: [] },
        }),
      },
      staging: {
        compile: () => {
          ++stagingCompileCalls;
          return { success: true, value: { motion, report: { statements: [] } } };
        },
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
      get stagingCompileCalls(): number {
        return stagingCompileCalls;
      },
    };
  }

  // Face at (0.4, 1.5, 8) stands STRICTLY BEHIND the camera (z = 5), facing the mirror at z = 0!
  const clear = buildMirrorFilm({ x: 0.4, y: 1.5, z: 8 }, { x: 10, y: 1.5, z: 0 });
  const baseCheck: IAutoMovieCompilerFilm.ICheck = {
    check: "framing",
    subject: { type: "shot-key", shotId: "dressing-table" },
    target: "face",
    interval: [0, 1],
    grid: { origin: 0, rate: { numerator: 1, denominator: 1 } },
  };
  // Control (proves old mirror-unaware behavior fails): without mirror, face behind camera is NOT framed.
  const directFraming = clear.film.inspect(baseCheck);
  assert.ok(directFraming.success);
  assert.equal(directFraming.value.samples[0]!.result, "violated");
  assert.equal(directFraming.value.samples[0]!.framed, 0);

  // Public film.inspect framing WITH mirror sees the face in the mirror!
  const mirrorFraming = clear.film.inspect({ ...baseCheck, mirror });
  assert.ok(mirrorFraming.success);
  assert.equal(mirrorFraming.value.samples[0]!.result, "passed");
  assert.equal(mirrorFraming.value.samples[0]!.framed, 1);

  // Public film.inspect visibility WITH mirror clears both camera->mirror and mirror->face legs
  // while ignoring the mirror's own surfaceId ("mirror-glass").
  const mirrorVis = clear.film.inspect({ ...baseCheck, check: "visibility", mirror });
  assert.ok(mirrorVis.success);
  assert.equal(mirrorVis.value.samples[0]!.result, "passed");
  assert.equal(mirrorVis.value.samples[0]!.blocker, null);

  // An obstacle standing on the mirror->face reflected ray blocks mirror visibility and is named!
  // Ray from camera (0, 1.5, 5) to reflected image (0.4, 1.5, -8) hits mirror at (0.4 * 5 / 13, 1.5, 0),
  // then travels to (0.4, 1.5, 8); placing lamp at midpoint (0.2769, 1.5, 4) intercepts leg 2.
  const blocked = buildMirrorFilm({ x: 0.4, y: 1.5, z: 8 }, { x: 0.28, y: 1.5, z: 4 });
  const blockedVis = blocked.film.inspect({ ...baseCheck, check: "visibility", mirror });
  assert.ok(blockedVis.success);
  assert.equal(blockedVis.value.samples[0]!.result, "violated");
  assert.equal(blockedVis.value.samples[0]!.blocker, "lamp/post");

  // A face standing behind the mirror (z = -2) fails both mirror framing and mirror visibility.
  const behind = buildMirrorFilm({ x: 0.4, y: 1.5, z: -2 }, { x: 10, y: 1.5, z: 0 });
  const behindFrame = behind.film.inspect({ ...baseCheck, mirror });
  assert.ok(behindFrame.success);
  assert.equal(behindFrame.value.samples[0]!.result, "violated");
  assert.equal(behindFrame.value.samples[0]!.framed, 0);
  const behindVis = behind.film.inspect({ ...baseCheck, check: "visibility", mirror });
  assert.ok(behindVis.success);
  assert.equal(behindVis.value.samples[0]!.result, "violated");
});

test("physical sight includes a blocker before the raster near plane and honors the terminal side", () => {
  const wall = { x: 0, y: -0.0625, z: -0.5 };
  const sight: Partial<IAutoMovieCompilerFilm.ICheck> = { check: "visibility",
    occlusions: [{ blocker: "wall/post", interval: [0, 1], reason: "door closes" }] };
  assert.deepEqual(inspect(wall, sight), { result: "violated", blocker: "wall/post" });
  assert.deepEqual(inspect(wall, sight, undefined, 1, undefined, {}, "terminal"),
    { result: "excepted", blocker: "wall/post" });
  assert.deepEqual(inspect({ ...wall, x: 2 }, sight), { result: "passed", blocker: null });
});

test("interleaved camera reads cannot change the push station selected by placement", () => {
  const pushes = [0.25, 0.5, 0.75].map((second) => ({
    second, position: null, sweep: { type: "clear" as const },
  }));
  assert.equal(inspectWithPushes(pushes, 0.5, "terminal", [], true).sweep, pushes[0]!.sweep);
  assert.equal(inspectWithPushes(pushes, 0.5, "start", [], true).sweep, pushes[1]!.sweep);
  assert.equal(inspectWithPushes(pushes, 0.25, "terminal", [], true).sweep?.type, "clear");
});
