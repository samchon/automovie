import type { IAutoMovieFilmView, IAutoMovieStagedMotion, IAutoMovieStagedSample } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { postMotion } from "../test/staged/postMotion";
import { keypoints } from "./keypoints";
import { stagedKeypoints } from "./stagedKeypoints";
import { viewKeypoints } from "./viewKeypoints";

const rotation = { x: 0, y: 0, z: 0, w: 1 };

const view: IAutoMovieFilmView = {
  camera: { position: { x: 0, y: 0, z: 0 }, rotation },
  projection: { left: -1, right: 1, bottom: -1, top: 1, near: 1, far: 10 },
} as unknown as IAutoMovieFilmView;

test("projects every link of a staged body under its own id, and refuses one that is not there", (): void => {
  const motion: IAutoMovieStagedMotion = postMotion({ x: 0, y: 0, z: -2 }, { x: 0, y: 0, z: 0 });
  const frames: Float64Array = Float64Array.of(-1, 0, -2, 0, 0, 0, 1, 0, 1, -2, 0, 0, 0, 1);
  const sample: Pick<IAutoMovieStagedSample, "bodies" | "second"> = { second: 1, bodies: [
    { type: "present", frames, velocities: null, rates: null, values: Float64Array.of(0), loose: [], looseSpeeds: null, cells: [] }] };
  const result: ReturnType<typeof stagedKeypoints> = stagedKeypoints(view, motion, sample, "post");
  assert.ok(result.success);
  assert.deepEqual(result.value, [
    { joint: "post", x: 0.25, y: 0.5, inFrame: true }, { joint: "arm", x: 0.5, y: 0.25, inFrame: true },
  ]);
  // The bodies of a view are asked in the same way.
  const whole: IAutoMovieStagedSample = { ...sample, side: "right", relations: new Int32Array(0) };
  assert.deepEqual(keypoints({ ...view, staged: { motion, sample: whole } }, "post"), result);
  const right: ReturnType<typeof stagedKeypoints> =
    stagedKeypoints(view, motion, sample, "post", { left: 0.5, right: 1, top: 0, bottom: 1 });
  assert.ok(right.success);
  assert.deepEqual(right.value.map(({ x, inFrame }) => [x, inFrame]), [[-0.5, false], [0, true]]);
  for (const [bodies, id, reason] of [
    [sample.bodies, "cart", /It has post/u], [[{ type: "absent" }], "post", /does not exist at 1 s/u],
  ] as const) {
    const refused: ReturnType<typeof stagedKeypoints> = stagedKeypoints(view, motion, { second: 1, bodies }, id);
    assert.ok(!refused.success);
    assert.match(refused.errors[0]!.reason, reason);
  }
});

test("Project all present actors in a single traversal of each compiled view", (): void => {
  for (const count of [16, 32]) {
    let idReads: number = 0;
    let rotationReads: number = 0;
    const baseBodies = Array.from({ length: count }, (_, index: number) => {
      const id: string = `actor-${index}`;
      const base = postMotion({ x: index * 0.1, y: 0, z: -2 }, { x: 0, y: 0, z: 0 }).bodies[0]!;
      return {
        ...base,
        get id(): string {
          ++idReads;
          return id;
        },
      };
    });
    const sampleBodies = Array.from({ length: count }, (_, index: number) => ({
      type: "present" as const,
      frames: Float64Array.of(
        -0.5 + index * 0.02, 0, index === count - 1 ? 2 : -2, 0, 0, 0, 1,
        0, 0.5, -2, 0, 0, 0, 1,
      ),
      velocities: null,
      rates: null,
      values: Float64Array.of(0),
      loose: [],
      looseSpeeds: null,
      cells: [],
    }));
    const countedView = {
      camera: {
        position: { x: 0, y: 0, z: 0 },
        get rotation(): typeof rotation {
          ++rotationReads;
          return rotation;
        },
      },
      projection: view.projection,
      staged: {
        motion: { ...postMotion({ x: 0, y: 0, z: -2 }, { x: 0, y: 0, z: 0 }), bodies: baseBodies },
        sample: { second: 1, side: "right" as const, bodies: sampleBodies, relations: new Int32Array(0) },
      },
    } as unknown as IAutoMovieFilmView;

    // Single-traversal projection: linear ID reads and one camera inverse.
    const batched = viewKeypoints(countedView);
    assert.ok(batched.success);
    assert.equal(batched.value.length, count);
    assert.equal(idReads, count);
    assert.equal(rotationReads, 1);
    // Last body's root lies behind the camera (+z = 2): NaN coordinates and out of frame.
    const behind = batched.value[count - 1]!.keypoints[0]!;
    assert.ok(Number.isNaN(behind.x) && Number.isNaN(behind.y) && behind.inFrame === false);

    // Control: calling per-actor keypoints(view, id) performs quadratic ID scans (136/528) and N inverses.
    idReads = 0;
    rotationReads = 0;
    const reference = Array.from({ length: count }, (_, index: number) => {
      const res = keypoints(countedView, `actor-${index}`);
      assert.ok(res.success);
      return { node: `actor-${index}`, keypoints: res.value };
    });
    assert.deepEqual(batched.value, reference);
    assert.equal(idReads, (count * (count + 1)) / 2);
    assert.equal(rotationReads, count);

    // Empty/all-absent view performs zero camera rotation inverses and zero crop checks.
    rotationReads = 0;
    const empty = viewKeypoints({
      ...countedView,
      staged: {
        ...countedView.staged,
        sample: {
          ...countedView.staged.sample,
          bodies: sampleBodies.map(() => ({ type: "absent" as const })),
        },
      },
    });
    assert.ok(empty.success);
    assert.deepEqual(empty.value, []);
    assert.equal(rotationReads, 0);

    // Invalid crop refuses without inverting camera rotation.
    rotationReads = 0;
    const invalidCrop = viewKeypoints(countedView, { left: 0.8, right: 0.2, top: 0, bottom: 1 });
    assert.equal(invalidCrop.success, false);
    assert.equal(rotationReads, 0);
  }
});
