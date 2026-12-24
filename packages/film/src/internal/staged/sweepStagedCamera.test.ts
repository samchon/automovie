import type { IAutoMovieCompilerFilm, IAutoMovieStagedSampleBody, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { postMotion } from "../test/staged/postMotion";
import type { ICameraLinks } from "./ICameraLinks";
import { earliestSweep } from "./earliestSweep";
import { prepareCameraLinks } from "./prepareCameraLinks";
import { sweepStagedCamera } from "./sweepStagedCamera";

/** The post stands 5 m along the way with a knob of 0.2 m, and the camera keeps 0.1 m free. */
function sweep(way: {
  readonly from?: IAutoMovieVector3;
  readonly to?: IAutoMovieVector3;
  readonly ball?: "camera" | "sight";
  readonly excluded?: ReadonlySet<number>;
  readonly body?: IAutoMovieStagedSampleBody;
}): IAutoMovieCompilerFilm.ISweep {
  const { from = at(0, 0), to = at(10, 0), ball = "camera", excluded, body = standing(5) } = way;
  const links: ReturnType<typeof prepareCameraLinks> = prepareCameraLinks(
    postMotion(at(0, 0), at(0, 0)), 0.1, { distance: 5e-3, angle: 0.1, time: 1e-4 });
  assert.ok(links.success);
  const prepared: ICameraLinks = links.value;
  return sweepStagedCamera(prepared, { bodies: [body] }, { from, to, ball, ...(excluded ? { excluded } : {}) });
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

test("a body that is absent or left out is not in the way", (): void => {
  assert.deepEqual(sweep({ excluded: new Set([0]) }), { type: "clear" });
  assert.deepEqual(sweep({ body: { type: "absent" } }), { type: "clear" });
});

test("the first outcome of a way counts, and an open part before a hit stays open", (): void => {
  const hit: IAutoMovieCompilerFilm.ISweep = { type: "hit", obstacle: "wall", safeFraction: 0.5, unsafeFraction: 0.51 };
  const open: IAutoMovieCompilerFilm.ISweep = { type: "uncertain", interval: [0.5, 0.6], reason: "Too thin." };
  const early: IAutoMovieCompilerFilm.ISweep = { type: "uncertain", interval: [0.2, 0.3], reason: "Too thin." };
  const inside: IAutoMovieCompilerFilm.ISweep = { type: "initial-overlap", obstacle: "floor" };
  assert.deepEqual(earliestSweep([]), { type: "clear" });
  for (const list of [[hit, open], [open, hit]]) assert.equal(earliestSweep([{ type: "clear" }, ...list]), hit);
  assert.equal(earliestSweep([hit, early]), early);
  assert.equal(earliestSweep([early, inside, hit]), inside);
});
