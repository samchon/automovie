import type { IAutoMovieCompilerFilm, IAutoMovieStagedSampleBody, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { postMotion } from "../test/staged/postMotion";
import type { ICameraLinks } from "./ICameraLinks";
import { prepareCameraLinks } from "./prepareCameraLinks";
import { prepareCameraSweep } from "./prepareCameraSweep";

/** The post stands 5 m along the way with a knob of 0.2 m, and the camera keeps 0.1 m free. */
function sweep(way: {
  readonly from?: IAutoMovieVector3;
  readonly to?: IAutoMovieVector3;
  readonly ball?: "camera" | "sight";
  readonly excluded?: ReadonlySet<number>;
  readonly body?: IAutoMovieStagedSampleBody;
}): IAutoMovieCompilerFilm.ISweep {
  const { from = at(0, 0), to = at(10, 0), ball = "camera", excluded, body = standing(5) } = way;
  const links: ReturnType<typeof prepareCameraLinks> = prepareCameraLinks(postMotion(at(0, 0), at(0, 0)),
    { radius: 0.1, tolerance: { distance: 5e-3, angle: 0.1, time: 1e-4 }, obstacles: [], left: new Set() });
  assert.ok(links.success);
  const prepared: ICameraLinks = links.value;
  return prepareCameraSweep(prepared, { bodies: [body] })({ from, to, ball, ...(excluded ? { excluded } : {}) });
}

function at(x: number, y: number): IAutoMovieVector3 {
  return { x, y, z: 0 };
}

function standing(x: number): IAutoMovieStagedSampleBody {
  return { type: "present", velocities: null, rates: null, values: Float64Array.of(0), loose: [], looseSpeeds: null, cells: [],
    frames: Float64Array.of(x, 0, 0, 0, 0, 0, 1, x, 0, 0, 0, 0, 0, 1) };
}

// The centres are 0.3 m apart at 4.7 m, which is 0.47 of the way. One half of the
// tolerance is kept as slack and the other is the finest step.
test("a camera stops a tolerance before the link in its way", (): void => {
  const hit: IAutoMovieCompilerFilm.ISweep = sweep({});
  assert.ok(hit.type === "hit");
  assert.equal(hit.obstacle, "post/post");
  assert.ok(hit.safeFraction <= 0.47 && hit.safeFraction > 0.469, `${hit.safeFraction}`);
  assert.ok(hit.unsafeFraction > hit.safeFraction);
});

test("a link beside the way counts by its least distance", (): void => {
  assert.equal(sweep({ from: at(0, 0.31), to: at(10, 0.31) }).type, "clear");
  assert.equal(sweep({ from: at(0, 0.29), to: at(10, 0.29) }).type, "hit");
  // A line of sight has no room of its own, so it passes where the camera does not.
  assert.equal(sweep({ from: at(0, 0.25), to: at(10, 0.25), ball: "sight" }).type, "clear");
  assert.equal(sweep({ from: at(0, 0.15), to: at(10, 0.15), ball: "sight" }).type, "hit");
});

test("a way that begins inside a link has no free part", (): void => {
  assert.deepEqual(sweep({ from: at(4.9, 0) }), { type: "initial-overlap", obstacle: "post/post" });
  assert.deepEqual(sweep({ from: at(4.9, 0), to: at(4.9, 0) }), { type: "initial-overlap", obstacle: "post/post" });
  assert.deepEqual(sweep({ from: at(3, 0), to: at(3, 0) }), { type: "clear" });
});

test("a sheet, a cord and a volume before the lens stop it where their points are, as they are joined after a cut", (): void => {
  const links: ReturnType<typeof prepareCameraLinks> = prepareCameraLinks(postMotion(at(0, 0), at(0, 0)),
    { radius: 0.1, tolerance: { distance: 5e-3, angle: 0.1, time: 1e-4 }, obstacles: [], left: new Set() });
  assert.ok(links.success);
  function meet(part: Omit<ICameraLinks["loose"][number], "id" | "of" | "part">, cells: Uint32Array | null = null): IAutoMovieCompilerFilm.ISweep {
    // A tetrahedron with its first face across the way at 5 m, away from the post.
    const body: IAutoMovieStagedSampleBody = { ...standing(5), cells: [cells],
      loose: [Float32Array.of(5, 9, -1, 5, 9, 1, 5, 11, 0, 6, 10, 0)] } as IAutoMovieStagedSampleBody;
    return prepareCameraSweep({ ...links.value!, loose: [{ ...part, id: "post/veil", of: 0, part: 0 }] },
      { bodies: [body] })({ from: at(0, 10), to: at(10, 10), ball: "camera" });
  }
  for (const [part, stop] of [
    [{ corners: 3, cells: Uint32Array.of(0, 1, 2), radius: 0.02 }, 4.88],
    [{ corners: 4, cells: Uint32Array.of(0, 1, 2, 3), radius: 0 }, 4.9],
    [{ corners: 2, cells: Uint32Array.of(2, 3), radius: 0.4 }, null],
  ] as const) {
    const hit: IAutoMovieCompilerFilm.ISweep = meet(part);
    assert.ok(hit.type === "hit" && hit.obstacle === "post/veil");
    // Half of the tolerance is slack and the other half is the finest step.
    if (stop !== null) assert.ok(hit.safeFraction * 10 <= stop && hit.safeFraction * 10 > stop - 0.01, `${hit.safeFraction}`);
  }
  assert.deepEqual(meet({ corners: 3, cells: Uint32Array.of(0, 1, 2), radius: 0.02 }, new Uint32Array()), { type: "clear" });
});

test("the bodies are placed once for all lines of an instant", (): void => {
  const links: ReturnType<typeof prepareCameraLinks> = prepareCameraLinks(postMotion(at(0, 0), at(0, 0)),
    { radius: 0.1, tolerance: { distance: 5e-3, angle: 0.1, time: 1e-4 }, obstacles: [], left: new Set() });
  assert.ok(links.success);
  let placed: number = 0;
  const post = standing(5) as Extract<IAutoMovieStagedSampleBody, { type: "present" }>;
  const body: IAutoMovieStagedSampleBody = { ...post, get frames(): Float64Array { ++placed; return post.frames; } };
  const past: ReturnType<typeof prepareCameraSweep> = prepareCameraSweep(links.value, { bodies: [body] });
  // One line leaves no trace in the next: the ball of the sight has moved between two of the camera.
  assert.deepEqual([past({ from: at(0, 0), to: at(10, 0), ball: "camera" }).type, past({ from: at(0, 0.25), to: at(10, 0.25), ball: "sight" }).type,
    past({ from: at(0, 0.31), to: at(10, 0.31), ball: "camera" }).type], ["hit", "clear", "clear"]);
  assert.equal(placed, 1);
});

test("a thing that stands still is in the way until the body that replaces it takes over", (): void => {
  const links: ReturnType<typeof prepareCameraLinks> = prepareCameraLinks(postMotion(at(0, 0), at(0, 0)),
    { radius: 0.1, tolerance: { distance: 5e-3, angle: 0.1, time: 1e-4 }, obstacles: [], left: new Set() });
  assert.ok(links.success);
  const bounds = { min: { x: 4.8, y: -0.2, z: -0.2 }, max: { x: 5.2, y: 0.2, z: 0.2 } };
  const solids: ICameraLinks["solids"] = links.value.solids.map((solid) => ({ ...solid, of: bounds, replacedBy: { body: 0, from: 1 } }));
  // At the second of the change the left side still has the thing, and the right side has the body.
  for (const [second, side, type] of [[0.5, "right", "hit"], [1, "left", "hit"], [1, "right", "clear"], [2, "right", "clear"]] as const) {
    const past: ReturnType<typeof prepareCameraSweep> = prepareCameraSweep({ ...links.value, solids }, { bodies: [standing(5)], second, side });
    for (const ball of ["camera", "sight"] as const)
      assert.equal(past({ from: at(0, 0), to: at(10, 0), ball }).type, type, `${second} ${side} ${ball}`);
  }
});

test("a body that is absent or left out is not in the way", (): void => {
  assert.deepEqual(sweep({ excluded: new Set([0]) }), { type: "clear" });
  assert.deepEqual(sweep({ body: { type: "absent" } }), { type: "clear" });
});
