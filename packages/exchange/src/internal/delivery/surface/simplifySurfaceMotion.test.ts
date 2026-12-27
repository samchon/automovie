import type { IAutoMovieMesh } from "@automovie/interface";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISurfaceMoment } from "./ISurfaceMoment";
import type { ISurfaceMotion } from "./ISurfaceMotion";
import { simplifySurfaceMotion } from "./simplifySurfaceMotion";

function moments(count: number, height: (t: number) => number): ISurfaceMoment[] {
  return Array.from({ length: count }, (_: unknown, k: number): ISurfaceMoment => {
    const time: number = (2 * k) / (count - 1);
    const mesh: IAutoMovieMesh = {
      positions: [0, height(time), 0, 1, 0, 0],
      normals: null,
      uvs: null,
      indices: null,
      skin: null,
    };
    return { time, mesh };
  });
}

test("keeps the ends of a straight motion and every sample of a zero tolerance", (): void => {
  const straight: ISurfaceMotion = simplifySurfaceMotion(moments(5, (t) => t), 0);
  assert.equal(straight.kept.length, 2);
  assert.deepEqual(straight.evidence, []);
  assert.equal(simplifySurfaceMotion(moments(5, (t) => t * t), 0).kept.length, 5);
});

test("tells the bends of an exact motion from the first vertex that leaves the line", (): void => {
  let reads: number = 0;
  const all: ISurfaceMoment[] = moments(240, (t) => t * t).map(({ time, mesh }): ISurfaceMoment => {
    const height: number = mesh.positions[1]!;
    const positions: Float32Array = new Proxy(new Float32Array(300).fill(height), {
      get: (target, key): unknown => {
        if (typeof key === "string" && /^\d/u.test(key)) ++reads;
        return Reflect.get(target, key, target);
      },
    });
    return { time, mesh: { ...mesh, positions } };
  });
  assert.equal(simplifySurfaceMotion(all, 0).kept.length, 240);
  // One vertex of three moments for each of the 238 samples between the ends.
  assert.equal(reads, 9 * 238);
});

test("holds each sample of a swing within the tolerance and reports the worst one", (): void => {
  const height = (t: number): number => 0.1 * Math.sin(Math.PI * t);
  const all: ISurfaceMoment[] = moments(61, height);
  const { kept, evidence }: ISurfaceMotion = simplifySurfaceMotion(all, 0.001);
  assert.ok(kept.length > 2 && kept.length < all.length);
  let worst: number = 0;
  for (const { time } of all) {
    const next: number = Math.max(1, kept.findIndex((entry) => entry.time >= time));
    const a: ISurfaceMoment = kept[next - 1]!;
    const b: ISurfaceMoment = kept[next]!;
    const u: number = (time - a.time) / (b.time - a.time);
    const drawn: number = (1 - u) * a.mesh.positions[1]! + u * b.mesh.positions[1]!;
    worst = Math.max(worst, Math.abs(drawn - height(time)));
  }
  assert.ok(worst <= 0.001);
  assert.equal(evidence.length, 1);
  assert.ok(evidence[0]!.maximum <= 0.001);
  assert.ok(nclose(evidence[0]!.maximum, worst, 1e-12));
});
