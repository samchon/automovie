import type { IAutoMovieCompilerFilm, IAutoMovieEnvironmentCollisionShape, IAutoMovieFilmView, IAutoMovieShotRegion, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { frameInputs } from "../camera/frameInputs";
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
    { filmSecond: 1, productionSecond: null, origin: { type: "start" } },
  ] as unknown as Parameters<typeof inspectSample>));
  return { result, blocker, ...(framed === undefined ? {} : { framed }) };
}

function inspectWithPushes(
  pushes: Parameters<typeof inspectSample>[1]["pushes"],
  filmSecond: number,
  type: "terminal" | "start",
  sides: string[],
): IAutoMovieCompilerFilm.ISample {
  const motion = postMotion({ x: 0, y: 0, z: -4 }, ORIGIN);
  const staged = prepareTestScene(motion, { subjects: [], radius: 0.1 });
  assert.ok(staged.success);
  const pushAt = prepareCameraPush(pushes);
  const reader = {
    binding: { shot: { subjects: [], clearance: { type: "refuse", radius: 0.1 } } },
    staged: staged.value,
    pushes,
    pushAt,
    read: (second: number, side: "left" | "right") => {
      pushAt(second, side);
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
      warnings: [sampleWarning],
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
  assert.equal(found.warnings.length, 1);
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
