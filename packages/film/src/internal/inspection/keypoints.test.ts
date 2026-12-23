import type { IAutoMovieFilmView } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { keypoints } from "./keypoints";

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

test("says that a performer without joints has no pose hint", (): void => {
  const result = keypoints(view([]), "body");
  assert.ok(!result.success);
  assert.match(result.errors[0]!.reason, /no joint/u);
});
