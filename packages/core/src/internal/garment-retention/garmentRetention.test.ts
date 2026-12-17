import { nclose } from "@automovie/config";
import type {
  IAutoMovieGarmentFabric,
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentTopology,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieCoreGarmentFabric as Fabric } from "../../garment/AutoMovieCoreGarmentFabric";
import { AutoMovieCoreGarmentRetention as Retention } from "../../garment/AutoMovieCoreGarmentRetention";

const knit: IAutoMovieGarmentFabric = {
  id: "synthetic knit", density: 0.2, thickness: 0.002,
  warp: 80, weft: 40, shear: 8, bending: 0.001, damping: 0.2,
};
const band: Retention.IBand = {
  direction: "warp", length: 0.5, width: 0.05,
  radius: 0.55 / (2 * Math.PI) - 0.001,
  maxStrain: 0.2, maxClearance: 0.01, segments: 64,
};
const still: Retention.IState = { slip: 0, velocity: 0 };
const release: Retention.IInterval = {
  pinned: false, friction: 0, duration: 0.1, acceleration: 0, load: -0.05,
};
// Absolute roundoff for metre-scale inputs, SI forces and pressures below 200 Pa.
const tolerance: number = 1e-12;

function admit<T>(result: Retention.Result<T>): T {
  assert.ok(result.success, JSON.stringify(result));
  return result.value;
}

describe("garmentRetention", () => {
  it("recovers the arc reaction from a closed shell with distinct cut coordinates at the seam", () => {
    for (const n of [8, 16, 32]) {
      const control = admit(Retention.prepare(knit, { ...band, segments: n }));
      // Each straight facet must have the length of one stretched material
      // interval. An inscribed polygon would shorten the sample.
      const radius: number = 0.55 / (2 * n * Math.sin(Math.PI / n));
      const flat: IAutoMovieVector2[] = [];
      const indices: number[] = [];
      const positions: IAutoMovieVector3[] = [];
      const normals: IAutoMovieVector3[] = [];
      const radial: IAutoMovieVector3[] = [];
      for (let i: number = 0; i <= n; ++i) {
        const u: number = band.length * i / n;
        flat.push({ x: u, y: 0 }, { x: u, y: band.width });
        if (i === n) break;
        const angle: number = 2 * Math.PI * i / n;
        const x: number = Math.cos(angle);
        const z: number = -Math.sin(angle);
        for (const y of [0, band.width]) {
          positions.push({ x: radius * x, y, z: radius * z });
          radial.push({ x, y: 0, z });
          normals.push({ x, y: 0, z });
        }
        const j: number = 2 * i;
        indices.push(j, j + 2, j + 3, j, j + 3, j + 1);
      }
      const pattern: IAutoMovieGarmentPattern = { panels: [{
        id: "band", grain: { x: 1, y: 0 }, edges: [{
          id: "outline", allowance: 0,
          points: [flat[0]!, flat[2 * n]!, flat[2 * n + 1]!, flat[1]!, flat[0]!],
        }],
      }] };
      const mesh: IAutoMovieGarmentTopology = {
        flat, indices, particles: flat.map((_, i) => i % (2 * n)), panels: flat.map(() => "band"),
        masses: new Array<number>(2 * n).fill(control.mass / (2 * n)),
        seams: [{ id: "closure", a: [0, 1], b: [2 * n, 2 * n + 1], notches: [null, null] }],
        rims: [0, 1].map((k) => ({
          particles: Array.from({ length: n }, (_, i) => k === 0 ? 2 * i : 2 * (n - i) - 1),
          names: new Array<string>(n).fill(k === 0 ? "bottom" : "top"),
        })),
      };
      const prepared = admit(Fabric.prepare(mesh, pattern, knit));
      const shell = admit(prepared.measure(positions, normals));
      const load: number = shell.reactions.reduce((sum, f, i) =>
        sum + f.x * radial[i]!.x + f.z * radial[i]!.z, 0);
      assert.ok(nclose(load, control.radial, tolerance));
      assert.ok(nclose(prepared.mass, control.mass, tolerance));
    }
  });

  it("balances a stretched cylinder and converges to its continuum pressure", () => {
    // Stretch 1.1 puts 0.105 Green strain on a 4 N strip. Conversion to
    // holding force gives 0.462 N, with total normal magnitude 2 pi T.
    const total: number = 2 * Math.PI * 0.462;
    let prior: number = Infinity;
    for (const segments of [8, 32, 128]) {
      const result = admit(Retention.prepare(knit, { ...band, segments }));
      assert.ok(nclose(result.mass, 0.005, tolerance));
      assert.ok(nclose(result.tension, 0.462, tolerance));
      assert.ok(nclose(result.pressure * 2 * Math.PI * band.radius * band.width, total, tolerance));
      const error: number = total - result.radial;
      // The chord deficit is bounded by x²/6 of the arc, x = pi / n.
      assert.ok(error > 0 && error < total * (Math.PI / segments) ** 2 / 6);
      assert.ok(error < prior / 15);
      prior = error;
    }
    const weft = admit(Retention.prepare(knit, { ...band, direction: "weft" }));
    assert.ok(nclose(weft.tension, 0.231, tolerance));
  });

  it("attributes zero-tension retention to pins and loses overlap on release", () => {
    const loose = admit(Retention.prepare(knit, { ...band, length: 0.56 }));
    const held = admit(loose.advance(still, { ...release, friction: 1, pinned: true }));
    assert.ok(nclose(loose.tension, 0, tolerance));
    assert.ok(nclose(held.support, 0.05, tolerance));
    assert.ok(nclose(held.coverage, 1, tolerance));
    const free = admit(loose.advance(held, { ...release, load: -loose.mass * 10, friction: 1 }));
    assert.ok(nclose(free.support, 0, tolerance));
    assert.ok(nclose(free.friction, 0, tolerance));
    assert.ok(nclose(free.slip, -0.05, tolerance));
    assert.ok(nclose(free.coverage, 0, tolerance));
  });

  it("separates sliding, static holding and reversal during axial acceleration", () => {
    const fitted = admit(Retention.prepare(knit, band));
    const held = admit(fitted.advance(still, { ...release, friction: 0.1, acceleration: 2 }));
    assert.ok(nclose(held.friction, 0.06, tolerance));
    assert.ok(nclose(held.slip, 0, tolerance));
    const moving = admit(fitted.advance(still, { ...release, friction: 0.025 / fitted.radial }));
    assert.ok(nclose(moving.velocity, -0.5, tolerance));
    assert.ok(nclose(moving.coverage, 0.5, tolerance));
    // Stop after 0.05 s at 10 m/s², then stick for the rest of the interval.
    const stopped = admit(fitted.advance(moving, { ...release, load: 0, friction: 0.05 / fitted.radial }));
    assert.ok(nclose(stopped.travel, 0.0125, tolerance));
    assert.ok(nclose(stopped.velocity, 0, tolerance));
    assert.ok(nclose(stopped.friction, 0.025, tolerance));
    const reversed = admit(fitted.advance(moving, { ...release, load: 0.05 }));
    assert.ok(nclose(reversed.slip, moving.slip, tolerance));
    assert.ok(nclose(reversed.travel, 0.025, tolerance));
    assert.ok(nclose(reversed.velocity, 0.5, tolerance));
  });

  it("rejects overstretch, excessive or unbounded clearance and a discontinuous pin", () => {
    // A 550 mm path fits a 500 mm band rated for 10% extension exactly.
    assert.ok(Retention.prepare(knit, { ...band, maxStrain: 0.1 }).success);
    for (const patch of [{ maxStrain: 0.09 }, { length: 0.75 }, { maxClearance: Infinity },
      { segments: 2 }, { width: NaN }])
      assert.ok(!Retention.prepare(knit, { ...band, ...patch }).success);
    const result = admit(Retention.prepare(knit, band));
    assert.ok(!result.advance({ ...still, velocity: 1 }, { ...release, pinned: true }).success);
    assert.ok(!result.advance(still, { ...release, friction: -1 }).success);
  });
});
