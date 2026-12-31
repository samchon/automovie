import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HumanQuadManifoldBuilder } from "./HumanQuadManifoldBuilder";
import type { IPackedSketchSolid } from "./IPackedSketchSolid";
import { createSolidDistanceHit } from "./createSolidDistanceHit";
import { evalPackedSolidSD } from "./evalPackedSolidSD";
import { packClosedSketchSolid } from "./packClosedSketchSolid";
import { projectSketchUnion } from "./projectSketchUnion";
import { resolveHumanJoinWidths } from "./resolveHumanJoinWidths";

function wedge(slope: number, offset: number = 0): IHumanSkinSketch {
  return {
    detail: 0.1,
    rows: [-80, 80].map((y): AutoMovieVector3Tuple[] => [
      [-80, y, -80], [80, y, -80], [80, y, slope * y + offset], [-80, y, slope * y + offset],
    ]),
  };
}

test.each(["hip", "shoulder", "neck"] as const)(
  "projects a %s collar without a shelf, cut-in or step across the blend",
  (join): void => {
    const slope: number = 0.25;
    const first = wedge(slope);
    const second = wedge(-slope);
    const width: number = resolveHumanJoinWidths({
      head: { ...first, half: 65 },
      arm: { ...second, half: 33 },
      leg: { ...second, half: 105 },
    })[join];
    const a: IPackedSketchSolid = packClosedSketchSolid(first, false, 0);
    const b: IPackedSketchSolid = packClosedSketchSolid(second, false, 1);
    const builder = new HumanQuadManifoldBuilder();
    // The blend ends where normal separation reaches the join width.
    // The even C2 cubic on the two half intervals has zero slope at the
    // centre and matches height, tangent and zero curvature at either exit.
    const half: number = width * Math.hypot(1, slope) / (2 * slope);
    const rise: number = slope * half;
    const vertices: number[] = [];
    const target: number[] = [];
    for (let i: number = -5; i <= 5; ++i) {
      const u: number = i / 4;
      const front: number = rise * Math.abs(u);
      target.push(Math.abs(u) >= 1 ? front : rise * (1 / 3 + u * u - Math.abs(u) ** 3 / 3));
      vertices.push(builder.addVertexXYZ(10, half * u, front, 0, i, 0));
    }
    const zeros = new Float64Array(vertices.length);
    const normals = { nx: zeros, ny: zeros, nz: new Float64Array(vertices.length).fill(1) };
    projectSketchUnion(builder, vertices, normals, a, b, width, width, false);

    // Allow 0.1 mm of skin error along the surface normal. The second
    // difference amplifies independent position errors by at most 1 + 2 + 1.
    const error: number = 0.1 * Math.hypot(1, slope);
    const z: number[] = vertices.map((v) => builder.getZ(v));
    for (const [i, point] of z.entries()) {
      assert.equal(builder.getY(vertices[i]!), half * ((i - 5) / 4));
      assert.ok(Math.abs(point - target[i]!) <= error, `row ${i}, ${point} vs ${target[i]} mm`);
      if (i > 0 && i < z.length - 1) {
        const turn: number = z[i - 1]! + z[i + 1]! - 2 * point;
        const expected: number = target[i - 1]! + target[i + 1]! - 2 * target[i]!;
        // These two planes form a convex profile. A change of sign at
        // the join would create a second inflection absent from either side.
        assert.ok(turn >= -1e-9, `reverse turn at row ${i}: ${turn} mm`);
        assert.ok(Math.abs(turn - expected) <= 4 * error);
      }
    }
  },
);

test("the two thighs meet before the pelvis joins their common front", (): void => {
  // At the centre of a cubic blend two coincident planes lift by width / 6.
  // The 12 mm groin blend brings both thighs level with the trunk at 2 mm.
  // The 24 mm hip blend then raises that single common plane by 4 mm.
  const trunk = packClosedSketchSolid(wedge(0, 2), false, 0);
  const left = packClosedSketchSolid(wedge(0), false, 1);
  const right = packClosedSketchSolid(wedge(0), true, 2);
  const zeros = new Float64Array(1);
  const normals = { nx: zeros, ny: zeros, nz: Float64Array.of(1) };
  function reach(pairFirst: boolean): number {
    const builder = new HumanQuadManifoldBuilder();
    const v: number = builder.addVertexXYZ(0, 0, 0, 0, 0, 0);
    projectSketchUnion(builder, [v], normals, trunk, left, 24, 12, false, right, 12, pairFirst);
    return builder.getZ(v);
  }
  assert.ok(Math.abs(reach(false) - 6) > 0.1);
  assert.ok(Math.abs(reach(true) - 6) <= 0.1);
});

function prism(count: number): IPackedSketchSolid {
  const rows: AutoMovieVector3Tuple[][] = [];
  for (let y: number = -count; y <= count; y += 2) {
    rows.push(Array.from({ length: count }, (_, i): AutoMovieVector3Tuple => {
      const angle: number = 2 * Math.PI * (i + 0.5) / count;
      return [10 * Math.sin(angle), y, 10 * Math.cos(angle)];
    }));
  }
  return packClosedSketchSolid({ rows, detail: 0.1 }, false, 0);
}

function cappedLoft(rings: number, column: (i: number) => [number, number]): IPackedSketchSolid {
  const reads = new Uint32Array(rings * 64);
  const rows = Array.from({ length: rings }, (_, y) => {
    const row = Array.from({ length: 64 }, (_, i): AutoMovieVector3Tuple => {
      const [x, z] = column(i);
      return [x, y, z];
    });
    return new Proxy(row, {
      get(points, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads[y * 64 + Number(key)]!;
        return Reflect.get(points, key);
      },
    });
  });
  const solid = packClosedSketchSolid({ rows, detail: 0.1, start: [0, 0, 0], end: [0, rings - 1, 0] }, false, 0);
  // Each fresh pack consumes every source point once. Two triangles per
  // wall quad and two 64-triangle fans close the full-resolution mesh.
  assert.ok(reads.every((n) => n === 1));
  assert.equal(solid.triangleCount, (rings - 1) * 64 * 2 + 2 * 64);
  return solid;
}

test("the cap of a closed cylinder is nearer than every side at an interior probe", (): void => {
  const solid = cappedLoft(16, (i) => [10 * Math.sin(i * Math.PI / 32), 10 * Math.cos(i * Math.PI / 32)]);
  const hit = createSolidDistanceHit();
  assert.ok(evalPackedSolidSD(solid, 2, 3, 0, 48, hit));
  assert.ok(Math.abs(hit.sd + 3) < 1e-12, `expected the lower cap, got ${hit.sd} mm`);
  assert.ok(Math.hypot(hit.cx - 2, hit.cy, hit.cz) < 1e-12);
  assert.ok(Math.abs(hit.ny + 1) < 1e-12);
});

test.each([16, 32])("a thin loft of %i rings finds the opposite wall from the nearest corner", (rings): void => {
  const ellipse = (i: number): [number, number] => {
    const t = i * Math.PI / 32;
    const angle = t + Math.PI * (1 - Math.cos(t)) / 128;
    return [60 * Math.sin(angle), -Math.cos(angle)];
  };
  const solid = cappedLoft(rings, ellipse);
  // The closest vertex is on the back at z = -1. The closest point
  // on the convex section is the perpendicular foot on its front chord.
  const [x, z] = ellipse(31);
  const [u, v] = ellipse(32);
  const dx = u - x;
  const dz = v - z;
  const share = ((1.1 - z) * dz - x * dx) / (dx * dx + dz * dz);
  assert.ok(share > 0 && share < 1);
  const cx = x + share * dx;
  const cz = z + share * dz;
  const distance = Math.hypot(cx, cz - 1.1);
  const hit = createSolidDistanceHit();
  assert.ok(evalPackedSolidSD(solid, 0, 3, 1.1, 48, hit));
  assert.ok(Math.abs(hit.sd - distance) < 1e-12, `${hit.sd} vs ${distance} mm`);
  assert.ok(Math.hypot(hit.cx - cx, hit.cy - 3, hit.cz - cz) < 1e-12);
});

test.each([16, 32])("a %i-sided loft rejects distant probes and bounds nearby triangle reads", (count): void => {
  const solid: IPackedSketchSolid = prism(count);
  let triangles: number = 0;
  let vertices: number = 0;
  const measured: IPackedSketchSolid = {
    ...solid,
    vx: new Proxy(solid.vx, {
      get(rows, key) {
        if (key !== "length") ++vertices;
        return Reflect.get(rows, key);
      },
    }),
    ax: new Proxy(solid.ax, {
      get(rows, key) {
        if (key !== "length") ++triangles;
        return Reflect.get(rows, key);
      },
    }),
  };
  const hit = createSolidDistanceHit();
  assert.equal(evalPackedSolidSD(measured, 0, 1, 30, 5, hit), false);
  assert.equal(vertices, 0);
  assert.equal(triangles, 0);

  // The first probe reaches only the face interior. Widen it to include
  // the vertices on the two rows flanking the column seam.
  const face: number = 10 * Math.cos(Math.PI / count);
  for (const distance of [-1, 1]) {
    const control = createSolidDistanceHit();
    const reach = 1.1;
    const z = face + distance;
    for (let i = 0; i < solid.vx.length; ++i)
      assert.ok(Math.hypot(solid.vx[i]!, solid.vy[i]! - 1, solid.vz[i]! - z) > reach);
    triangles = vertices = 0;
    assert.ok(evalPackedSolidSD(measured, 0, 1, z, reach, control));
    // At y = 1 the probe reaches three 2 mm bands. Bound work by the
    // former pair of eight-quad strips flanking the seam in each band.
    assert.ok(triangles > 0 && triangles <= 3 * 2 * 8 * 2, `${triangles} face-only triangle reads`);
    // Two incident bands and one adjacent band on either side, at most five
    // quads per band, two triangles per quad.
    const bound: number = 4 * 5 * 2;
    triangles = vertices = 0;
    assert.ok(evalPackedSolidSD(measured, 0, 1, z, 5, hit));
    assert.ok(vertices <= count * (count + 1));
    assert.ok(triangles > 0 && triangles <= bound);
    assert.deepEqual(hit, control);
    assert.ok(Math.abs(hit.sd - distance) < 1e-12);
    assert.ok(Math.abs(hit.cz - face) < 1e-12);
  }
});
