import { vclose } from "@automovie/config";
import type { IAutoMovieFilmView, IAutoMovieStagedMotion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { linkFrame } from "../staged/linkFrame";
import { postMotion } from "../test/staged/postMotion";
import { prepareTestScene } from "../test/staged/prepareTestScene";
import type { ISceneReader } from "./ISceneReader";
import { publishView } from "./publishView";
import { stagedScene } from "./stagedScene";

test("a view of a staged scene has its bodies where they are at that second", (): void => {
  const motion: IAutoMovieStagedMotion = postMotion({ x: -4, y: 0, z: 0 }, { x: 2, y: 0, z: 0 });
  const scene: ReturnType<typeof prepareTestScene> = prepareTestScene(motion);
  assert.ok(scene.success);
  const reader: ISceneReader = stagedScene(...([{}, {}, scene.value] as unknown as Parameters<typeof stagedScene>));
  const read: ISceneReader.ISample | null = reader.read(1);
  assert.ok(read);
  const shown: IAutoMovieFilmView = publishView({ shotId: "shot", shotSecond: 1, ...read.view() } as unknown as IAutoMovieFilmView);
  // The post has gone from -4 m to -2 m.
  const [post] = shown.staged!.sample.bodies;
  assert.ok(post?.type === "present");
  assert.ok(vclose(linkFrame(post, 0).position, { x: -2, y: 0, z: 0 }, 1e-12));
  assert.equal(shown.staged!.motion, motion);
  assert.deepEqual([shown.performance.filmSecond, shown.performance.performers], [1, []]);
  assert.equal(reader.read(4.1), null);
});
