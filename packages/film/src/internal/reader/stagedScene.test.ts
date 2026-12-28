import { vclose } from "@automovie/config";
import type { IAutoMovieFilmView, IAutoMovieStagedMotion } from "@automovie/interface";
import { AutoMovieKinematicsStagedSampling } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { postMotion } from "../test/staged/postMotion";
import { prepareTestScene } from "../test/staged/prepareTestScene";
import type { ISceneReader } from "./ISceneReader";
import { publishView } from "./publishView";
import { stagedScene } from "./stagedScene";

test("a site of a placement that a body stands for is read on the link that carries it", (): void => {
  const frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const scene: ReturnType<typeof prepareTestScene> = prepareTestScene(
    postMotion({ x: -4, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }),
    { replaces: new Map([["post", { path: ["post"], iterations: [] }]]), placements: [{ id: "post", path: ["post"], iterations: [], frame }] },
  );
  assert.ok(scene.success);
  const [post] = stagedScene(scene.value).read(1)!.moved;
  // The flag is one metre out on the arm, which stands 30 degrees about the up axis.
  assert.ok(vclose(post!.carried({ id: "flag" })!.position, { x: -2 + Math.sqrt(3) / 2, y: 0, z: -0.5 }, 1e-12));
  assert.ok(vclose(post!.carried({ id: "arm" })!.position, { x: -2, y: 0, z: 0 }, 1e-12));
  assert.equal(post!.carried({ id: "handle" }), null);
});

test("a view of a staged scene has its bodies where they are at that second", (): void => {
  const motion: IAutoMovieStagedMotion = postMotion({ x: -4, y: 0, z: 0 }, { x: 2, y: 0, z: 0 });
  const scene: ReturnType<typeof prepareTestScene> = prepareTestScene(motion);
  assert.ok(scene.success);
  const reader: ISceneReader = stagedScene(scene.value);
  const read: ISceneReader.ISample | null = reader.read(1);
  assert.ok(read);
  const shown: IAutoMovieFilmView = publishView({ shotId: "shot", shotSecond: 1, ...read.view() } as unknown as IAutoMovieFilmView);
  // The post has gone from -4 m to -2 m.
  const [post] = shown.staged!.sample.bodies;
  assert.ok(post?.type === "present");
  assert.ok(vclose(AutoMovieKinematicsStagedSampling.linkFrame(post, 0).position, { x: -2, y: 0, z: 0 }, 1e-12));
  assert.equal(shown.staged!.motion, motion);
  assert.equal(reader.read(4.1), null);
});
