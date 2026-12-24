import type { IAutoMovieFilmView, IAutoMovieStagedMotion, IAutoMovieStagedSample } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { postMotion } from "../test/staged/postMotion";
import { keypoints } from "./keypoints";
import { stagedKeypoints } from "./stagedKeypoints";

const rotation = { x: 0, y: 0, z: 0, w: 1 };

function view(joints: readonly (readonly [path: readonly string[], x: number, z: number])[]): IAutoMovieFilmView {
  return {
    camera: { position: { x: 0, y: 0, z: 0 }, rotation },
    projection: { left: -1, right: 1, bottom: -1, top: 1, near: 1, far: 10 },
    performance: { performers: [{ id: "body", frames: joints.map(([path, x, z]) => ({
      type: "joint", performer: "body", path,
      world: { translation: { x, y: 0, z }, rotation, scale: { x: 1, y: 1, z: 1 } },
    })) }] },
  } as unknown as IAutoMovieFilmView;
}

test("projects the joints of any body, each once and under its own path", (): void => {
  const result = keypoints(view([
    [["withers"], 0, -2], [["left", "wheel"], -1, -2], [["right", "wheel"], 1, -2], [["withers"], 0, -2], [["tail"], 0, 2], [["head"], 0, -2],
  ]), "body");
  assert.ok(result.success);
  assert.deepEqual(result.value, [
    { joint: "withers", x: 0.5, y: 0.5, inFrame: true },
    { joint: "left/wheel", x: 0.25, y: 0.5, inFrame: true },
    { joint: "right/wheel", x: 0.75, y: 0.5, inFrame: true },
    { joint: "tail", x: NaN, y: NaN, inFrame: false },
    { joint: "head", bone: "head", x: 0.5, y: 0.5, inFrame: true },
  ]);
});

test("projects every link of a staged body under its own id, and refuses one that is not there", (): void => {
  const motion: IAutoMovieStagedMotion = postMotion({ x: 0, y: 0, z: -2 }, { x: 0, y: 0, z: 0 });
  const frames: Float64Array = Float64Array.of(-1, 0, -2, 0, 0, 0, 1, 0, 1, -2, 0, 0, 0, 1);
  const sample: Pick<IAutoMovieStagedSample, "bodies" | "second"> = { second: 1, bodies: [
    { type: "present", frames, velocities: null, rates: null, values: Float64Array.of(0), loose: [], looseSpeeds: null, cells: [] }] };
  const result: ReturnType<typeof stagedKeypoints> = stagedKeypoints(view([]), motion, sample, "post");
  assert.ok(result.success);
  assert.deepEqual(result.value, [
    { joint: "post", x: 0.25, y: 0.5, inFrame: true }, { joint: "arm", x: 0.5, y: 0.25, inFrame: true },
  ]);
  // A view of a staged scene holds no performer, and its bodies are asked in the same way.
  const whole: IAutoMovieStagedSample = { ...sample, side: "right", relations: new Int32Array(0) };
  assert.deepEqual(keypoints({ ...view([]), staged: { motion, sample: whole } }, "post"), result);
  const right: ReturnType<typeof stagedKeypoints> =
    stagedKeypoints(view([]), motion, sample, "post", { left: 0.5, right: 1, top: 0, bottom: 1 });
  assert.ok(right.success);
  assert.deepEqual(right.value.map(({ x, inFrame }) => [x, inFrame]), [[-0.5, false], [0, true]]);
  for (const [bodies, id, reason] of [
    [sample.bodies, "cart", /It has post/u], [[{ type: "absent" }], "post", /does not exist at 1 s/u],
  ] as const) {
    const refused: ReturnType<typeof stagedKeypoints> = stagedKeypoints(view([]), motion, { second: 1, bodies }, id);
    assert.ok(!refused.success);
    assert.match(refused.errors[0]!.reason, reason);
  }
});

test("says that a performer without joints has no pose hint", (): void => {
  const result = keypoints(view([]), "body");
  assert.ok(!result.success);
  assert.match(result.errors[0]!.reason, /no joint/u);
});
