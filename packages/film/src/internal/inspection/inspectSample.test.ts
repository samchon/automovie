import type { IAutoMovieCompilerFilm, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { frameInputs } from "../camera/frameInputs";
import { pairMotion } from "../test/staged/pairMotion";
import { postMotion } from "../test/staged/postMotion";
import { prepareTestScene } from "../test/staged/prepareTestScene";
import { inspectSample } from "./inspectSample";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Check a shot from the origin along -z, with 0.1 m kept free, that frames the base of a
 * post 4 m ahead, 0.5 m below its middle. A wall of the same form stands at a place.
 */
function inspect(wall: IAutoMovieVector3, check: Partial<IAutoMovieCompilerFilm.ICheck>): Pick<IAutoMovieCompilerFilm.ISample, "result" | "blocker"> {
  const subjects: readonly unknown[] = [{ id: "hero", performer: "post", hard: null, dead: null, frames: [{ type: "site", path: ["base"] }] }];
  const motion = pairMotion(postMotion({ x: 0, y: 0, z: -4 }, ORIGIN), postMotion(wall, ORIGIN), "wall");
  const staged: ReturnType<typeof prepareTestScene> = prepareTestScene(motion, { subjects, radius: 0.1 });
  assert.ok(staged.success);
  const shot = { subjects, clearance: { type: "refuse", radius: 0.1 }, focus: { type: "distance", metres: 4 },
    placement: { type: "fixed" } };
  const { result, blocker } = inspectSample(...([{}, {},
    { target: "hero", representation: "proxy", ...check },
    { binding: { shot }, inputs: frameInputs(shot as unknown as Parameters<typeof frameInputs>[0]), obstacles: [], pushes: [], staged: staged.value,
      read: () => ({ success: true, value: {
        camera: { position: ORIGIN, rotation: { ...ORIGIN, w: 1 } }, projection: { left: -1, right: 1, bottom: -1, top: 1, near: 1, far: 10 },
        performance: { performers: [], shapes: [] }, staged: { motion, sample: staged.value.read(1) },
      } }) },
    { filmSecond: 1, productionSecond: null, origin: { type: "start" } },
  ] as unknown as Parameters<typeof inspectSample>));
  return { result, blocker };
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

test("a body of a staging that enters the ball of the camera is named, and one beside it is not", (): void => {
  // The knob of 0.2 m and the ball of 0.1 m touch when their middles are 0.3 m apart.
  assert.deepEqual(inspect({ x: 0.29, y: 0, z: 0 }, { check: "clearance" }), { result: "violated", blocker: "wall/post" });
  assert.deepEqual(inspect({ x: 0.31, y: 0, z: 0 }, { check: "clearance" }), { result: "passed", blocker: null });
});

test("a region of a staged body is found in the picture", (): void => {
  assert.equal(inspect({ x: 3, y: 0, z: 0 }, { check: "framing" }).result, "passed");
});
