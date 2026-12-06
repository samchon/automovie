import type {
  IAutoMovieCamera,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieReviewNote,
  IAutoMovieShot,
  IAutoMovieTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { cameraNotes } from "./cameraNotes";
import type { IPerformer } from "./IPerformer";

function transform(x: number, y: number, z: number): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

/** A square 60° camera at the origin looking down -z. */
const CAMERA: IAutoMovieCamera = {
  id: "cam",
  transform: transform(0, 0, 0),
  fovY: 60,
  near: 0.1,
  far: 100,
  depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 100 },
};

const SHOT: IAutoMovieShot = {
  id: "shot",
  name: null,
  scene: "s",
  camera: "cam",
  cameraMotion: null,
  performances: [],
  objectMotions: [],
  duration: 1,
};

/** A root path through `keys` of `[time, x, z]`, linear between keys. */
function performer(
  name: string,
  keys: readonly (readonly [number, number, number])[],
): IPerformer {
  const motion: IAutoMovieMotion = {
    id: name,
    skeleton: "skeleton",
    duration: 1,
    loop: "none",
    keyframes: keys.map(
      ([time, x, z]: readonly [number, number, number]): IAutoMovieKeyframe => ({
        time,
        pose: { skeleton: "skeleton", root: transform(x, 0, z), joints: [] },
        expression: null,
        easing: "linear",
        bezier: null,
      }),
    ),
  };
  return {
    name,
    node: {
      id: name,
      model: "m",
      transform: transform(0, 0, 0),
      motion: null,
      pose: null,
    },
    motion,
    offset: 0,
  };
}

function read(
  performers: readonly IPerformer[],
  times: readonly number[],
): IAutoMovieReviewNote[] {
  return cameraNotes({
    beat: "b1",
    shot: SHOT,
    camera: CAMERA,
    performers,
    times,
    aspect: 1,
    silhouetteRadius: 0.35,
  });
}

/** `k / rate` for every k whose time lies in [0, 1]. */
function grid(rate: number): number[] {
  return Array.from({ length: rate + 1 }, (_: unknown, k: number): number => k / rate);
}

describe("cameraNotes", (): void => {
  test("a subject on the forward ray earns no note", (): void => {
    assert.deepEqual(read([performer("hero", [[0, 0, -5], [1, 0, -5]])], grid(24)), []);
  });

  // At z = -5 a square 60° frame spans |x| <= 5 tan 30° = 2.887 m. The path
  // leaves it only around the 24 fps frame at 1/24 s, where x = 20 m; every
  // 12 Hz instant k/12 = 2k/24 is a key at x = 0.
  test("a one-frame exit at a 24 fps delivery is seen on the 24 fps grid and missed at 12 Hz", (): void => {
    const hero: IPerformer = performer("hero", [
      [0, 0, -5],
      [1 / 24, 20, -5],
      [2 / 24, 0, -5],
      [1, 0, -5],
    ]);
    const frames: IAutoMovieReviewNote[] = read([hero], grid(24));
    assert.equal(frames.length, 1);
    assert.match(frames[0]!.issue, /^subject "hero" leaves the camera frame at t=0\.042s/u);
    assert.deepEqual(read([hero], grid(12)), []);
  });

  test("a subject behind the lens or past the far plane leaves the frame at the first such time", (): void => {
    const behind: IAutoMovieReviewNote[] = read(
      [performer("hero", [[0, 0, -5], [0.5, 0, -5], [1, 0, 5]])],
      [0, 0.5, 0.75, 1],
    );
    // Linear from z = -5 at 0.5 s to z = 5 at 1 s crosses the lens at 0.75 s,
    // nearer than the 0.1 m near plane there.
    assert.equal(behind.length, 1);
    assert.match(behind[0]!.issue, /at t=0\.75s/u);
    assert.match(
      read([performer("hero", [[0, 0, -101], [1, 0, -101]])], [0, 1])[0]!.issue,
      /at t=0s/u,
    );
  });

  test("two subjects on one line of sight merge; subjects apart by more than their angular radii do not", (): void => {
    // Angle 0 against atan(0.35 / 5) + atan(0.35 / 10).
    const stacked: IAutoMovieReviewNote[] = read(
      [performer("a", [[0, 0, -5], [1, 0, -5]]), performer("b", [[0, 0, -10], [1, 0, -10]])],
      [0, 1],
    );
    assert.deepEqual(
      stacked.map((note: IAutoMovieReviewNote): string => note.issue.slice(0, 41)),
      ['subjects "a" and "b" merge in silhouette '],
    );
    // 2 atan(2 / 5) = 43.6° against 2 atan(0.35 / sqrt(29)) = 7.4°.
    assert.deepEqual(
      read(
        [performer("a", [[0, -2, -5], [1, -2, -5]]), performer("b", [[0, 2, -5], [1, 2, -5]])],
        [0, 1],
      ),
      [],
    );
  });

  test("a pair with a subject nearer than the near plane is left to the framing note", (): void => {
    const notes: IAutoMovieReviewNote[] = read(
      [performer("a", [[0, 0, -0.05], [1, 0, -0.05]]), performer("b", [[0, 0, -5], [1, 0, -5]])],
      [0, 1],
    );
    assert.deepEqual(
      notes.map((note: IAutoMovieReviewNote): string => note.issue.slice(0, 13)),
      ['subject "a" l'],
    );
  });
});
