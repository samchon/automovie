import { refineSubdivisionCage } from "./refineSubdivisionCage";
import assert from "node:assert/strict";
import type { IAutoMovieSubdivisionCage } from "@automovie/interface";
import { describe, test } from "vitest";

import { subdivideSurface } from "../subdivision-refinement/subdivideSurface";
import { evaluateSubdivisionStencilTable } from "./evaluateSubdivisionStencilTable";

// Cube cage [-1, 1]^3: vertex i sits at (x, y, z) from bits 0, 1 and 2 of i; quads wind outward.
const CUBE_POSITIONS: number[] = Array.from(
  { length: 24 },
  (_: unknown, at: number): number =>
    2 * ((Math.floor(at / 3) >> (at % 3)) & 1) - 1,
);
const CUBE_FACES: number[][] = [
  [0, 2, 3, 1],
  [4, 5, 7, 6],
  [0, 1, 5, 4],
  [2, 6, 7, 3],
  [0, 4, 6, 2],
  [1, 3, 7, 5],
];

function cube(sharpness?: number): IAutoMovieSubdivisionCage {
  const edges = new Set<string>();
  const creases: NonNullable<IAutoMovieSubdivisionCage["creases"]>[number][] =
    [];
  if (sharpness !== undefined)
    for (const face of CUBE_FACES)
      for (let k: number = 0; k < 4; ++k) {
        const a = face[k]!;
        const b = face[(k + 1) % 4]!;
        const key = `${Math.min(a, b)},${Math.max(a, b)}`;
        if (edges.has(key)) continue;
        edges.add(key);
        creases.push({ from: a, to: b, sharpness });
      }
  return {
    positions: CUBE_POSITIONS,
    faces: CUBE_FACES,
    ...(sharpness === undefined ? {} : { creases }),
  };
}

function near(actual: ArrayLike<number>, expected: ArrayLike<number>, tolerance: number, what: string): void {
  assert.equal(actual.length, expected.length, what);
  for (let i: number = 0; i < actual.length; ++i)
    assert.ok(
      Math.abs(actual[i]! - expected[i]!) <= tolerance,
      `${what}[${i}]: ${actual[i]} vs ${expected[i]}`,
    );
}

function topology(faces: Int32Array): { vertices: number; edges: number; quads: number } {
  const edges = new Set<string>();
  let vertices = 0;
  for (let q: number = 0; q < faces.length; q += 4) {
    for (let k: number = 0; k < 4; ++k) {
      const a = faces[q + k]!;
      const b = faces[q + ((k + 1) % 4)]!;
      vertices = Math.max(vertices, a + 1, b + 1);
      edges.add(`${Math.min(a, b)},${Math.max(a, b)}`);
    }
  }
  return { vertices, edges: edges.size, quads: faces.length / 4 };
}

describe("refineSubdivisionCage", () => {
  test("matches direct Catmull-Clark limit positions for smooth, sharp and semi-sharp cubes", () => {
    for (const levels of [1, 2, 3])
      for (const sharpness of [undefined, 2, 2.5, Infinity]) {
        const cage = cube(sharpness);
        const surface = subdivideSurface({ cage, levels });
        const table = refineSubdivisionCage({
          cage,
          levels,
          projectToLimit: true,
          semanticCageLoops: { equator: [0, 1, 5, 4] },
        });
        assert.equal(table.refinedVertexCount, surface.limitPositions.length / 3);
        assert.deepEqual(table.quads, Int32Array.from(surface.faces));
        const positions = new Float64Array(3 * table.refinedVertexCount);
        const normals = new Float64Array(3 * table.refinedVertexCount);
        evaluateSubdivisionStencilTable(
          table,
          cage.positions,
          positions,
          normals,
        );
        near(
          positions,
          surface.limitPositions,
          1e-10,
          `levels ${levels} sharpness ${sharpness}`,
        );
        for (let i: number = 0; i < normals.length; i += 3)
          assert.ok(
            Math.abs(Math.hypot(normals[i]!, normals[i + 1]!, normals[i + 2]!) - 1) <= 1e-12,
          );
      }
  });

  test("takes the fewest levels whose vertices keep a permitted distance from their limits", () => {
    const cage = cube();
    const miss = (levels: number): number => {
      const [controls, limits] = [false, true].map((projectToLimit: boolean): Float64Array => {
        const table = refineSubdivisionCage({ cage, levels, projectToLimit });
        const out = new Float64Array(3 * table.refinedVertexCount);
        evaluateSubdivisionStencilTable(table, CUBE_POSITIONS, out);
        return out;
      });
      let most: number = 0;
      for (let i: number = 0; i < controls!.length; i += 3)
        most = Math.max(
          most,
          Math.hypot(controls![i]! - limits![i]!, controls![i + 1]! - limits![i + 1]!, controls![i + 2]! - limits![i + 2]!),
        );
      return most;
    };
    for (const deviation of [0.5, 0.02, 0.002]) {
      const { levels } = refineSubdivisionCage({ cage, levels: { deviation } });
      assert.ok(miss(levels) <= deviation, `${deviation}: ${levels}`);
      assert.ok(levels === 1 || miss(levels - 1) > deviation, `${deviation}: ${levels}`);
    }
    assert.throws(() => refineSubdivisionCage({ cage, levels: { deviation: 0 } }), /positive deviation/);
  });

  test("orients refined cube normals outward for smooth and infinitely sharp cages", () => {
    for (const sharpness of [undefined, Infinity]) {
      const table = refineSubdivisionCage({
        cage: cube(sharpness),
        levels: 2,
        projectToLimit: true,
      });
      const positions = new Float64Array(3 * table.refinedVertexCount);
      const normals = new Float64Array(3 * table.refinedVertexCount);
      evaluateSubdivisionStencilTable(
        table,
        CUBE_POSITIONS,
        positions,
        normals,
      );
      for (let i: number = 0; i < positions.length; i += 3) {
        const dot: number =
          positions[i]! * normals[i]! +
          positions[i + 1]! * normals[i + 1]! +
          positions[i + 2]! * normals[i + 2]!;
        assert.ok(dot > 0, `outward normal ${i / 3}: dot ${dot}`);
      }
    }
  });

  test("keeps an infinitely sharp cube exact and a smooth cube closed with Euler characteristic two", () => {
    const sharp = refineSubdivisionCage({ cage: cube(Infinity), levels: 2 });
    const sharpPositions = new Float64Array(3 * sharp.refinedVertexCount);
    evaluateSubdivisionStencilTable(sharp, CUBE_POSITIONS, sharpPositions);
    near(
      sharpPositions.slice(0, CUBE_POSITIONS.length),
      CUBE_POSITIONS,
      1e-12,
      "sharp corners",
    );
    for (let i: number = 0; i < sharpPositions.length; i += 3) {
      const distance = Math.min(
        1 - Math.abs(sharpPositions[i]!),
        1 - Math.abs(sharpPositions[i + 1]!),
        1 - Math.abs(sharpPositions[i + 2]!),
      );
      assert.ok(distance >= -1e-12 && distance <= 1e-12, `on cube surface ${distance}`);
    }
    const smooth = refineSubdivisionCage({ cage: cube(), levels: 2 });
    const topo = topology(smooth.quads);
    assert.equal(topo.vertices, smooth.refinedVertexCount);
    assert.equal(topo.vertices - topo.edges + topo.quads, 2);
    assert.equal(smooth.triangles.length, 6 * topo.quads);
  });

  test("propagates semantic loop names and face-varying UVs with fixed topology", () => {
    const uvs = [0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1];
    const strip: IAutoMovieSubdivisionCage = {
      positions: [0, 0, 0, 1, 0, 0, 2, 0, 0, 0, 1, 0, 1, 1, 0, 2, 1, 0],
      faces: [
        [0, 1, 4, 3],
        [1, 2, 5, 4],
      ],
      uvs,
      uvFaces: [
        [0, 1, 2, 3],
        [4, 5, 6, 7],
      ],
    };
    const table = refineSubdivisionCage({
      cage: strip,
      levels: 2,
      semanticCageLoops: { boundary: [0, 1, 2, 5, 4, 3] },
    });
    const loop = table.semanticLoops["boundary"]!;
    assert.equal(loop.length, 6 * 4);
    const edges = new Set<string>();
    for (let q: number = 0; q < table.quads.length; q += 4)
      for (let k: number = 0; k < 4; ++k) {
        const a = table.quads[q + k]!;
        const b = table.quads[q + ((k + 1) % 4)]!;
        edges.add(`${Math.min(a, b)},${Math.max(a, b)}`);
      }
    for (let i: number = 1; i <= loop.length; ++i) {
      const a = loop[i - 1]!;
      const b = loop[i % loop.length]!;
      assert.ok(edges.has(`${Math.min(a, b)},${Math.max(a, b)}`));
    }
    const surface = subdivideSurface({ cage: strip, levels: 2 });
    near(table.uvs!, surface.uvs!, 1e-15, "uvs");
    assert.deepEqual([
      table.uvFaces!.length,
      Array.from(table.uvFaces!),
    ], [
      surface.uvFaces!.length,
      surface.uvFaces,
    ]);
    const first = new Float64Array(3 * table.refinedVertexCount);
    const second = new Float64Array(3 * table.refinedVertexCount);
    evaluateSubdivisionStencilTable(table, strip.positions, first);
    evaluateSubdivisionStencilTable(table, strip.positions, second);
    near(second, first, 0, "deterministic strip positions");
    // Editing cage positions keeps topology and UVs unchanged.
    const moved = strip.positions.map((x: number, i: number): number =>
      i % 3 === 1 ? x * 2 : x,
    );
    evaluateSubdivisionStencilTable(table, moved, second);
    let changed: number = 0;
    for (let i: number = 0; i < first.length; ++i)
      changed = Math.max(changed, Math.abs(first[i]! - second[i]!));
    assert.ok(changed > 1e-9, `edited positions moved by ${changed}`);
    assert.equal(table.semanticLoops["boundary"]!.length, loop.length);
  });

  test("matches a dart vertex with one sharp interior edge", () => {
    const positions: number[] = [];
    for (let j: number = 0; j < 4; ++j)
      for (let i: number = 0; i < 4; ++i) positions.push(i, j, 0);
    const faces: number[][] = [];
    for (let j: number = 0; j < 3; ++j)
      for (let i: number = 0; i < 3; ++i) {
        const a = j * 4 + i;
        faces.push([a, a + 1, a + 5, a + 4]);
      }
    for (const sharpness of [2.5, 10, Infinity])
      for (const levels of [1, 2] as const) {
        const cage: IAutoMovieSubdivisionCage = {
          positions,
          faces,
          creases: [{ from: 5, to: 6, sharpness }],
        };
        const table = refineSubdivisionCage({ cage, levels });
        const out = new Float64Array(3 * table.refinedVertexCount);
        evaluateSubdivisionStencilTable(table, positions, out);
        near(
          out,
          subdivideSurface({ cage, levels }).limitPositions,
          1e-10,
          `dart ${sharpness} level ${levels}`,
        );
      }
  });

  test("matches direct limits when a crease meets an open boundary", () => {
    const columns: number = 4;
    const rows: number = 3;
    const positions: number[] = [];
    for (let j: number = 0; j < rows; ++j)
      for (let i: number = 0; i < columns; ++i) positions.push(i, j, 0);
    const faces: number[][] = [];
    for (let j: number = 0; j + 1 < rows; ++j)
      for (let i: number = 0; i + 1 < columns; ++i) {
        const a: number = j * columns + i;
        faces.push([a, a + 1, a + columns + 1, a + columns]);
      }
    const cage: IAutoMovieSubdivisionCage = {
      positions,
      faces,
      creases: [
        { from: 1, to: 5, sharpness: 2.5 },
        { from: 5, to: 9, sharpness: 2.5 },
      ],
    };
    for (const levels of [1, 2] as const) {
      const table = refineSubdivisionCage({ cage, levels });
      const out = new Float64Array(3 * table.refinedVertexCount);
      evaluateSubdivisionStencilTable(table, positions, out);
      near(
        out,
        subdivideSurface({ cage, levels }).limitPositions,
        1e-10,
        `boundary crease level ${levels}`,
      );
    }
  });

  test("propagates semantic face tags and refuses malformed loop, face and cage inputs", () => {
    const one = refineSubdivisionCage({
      cage: cube(),
      levels: 1,
      semanticCageFaces: { second: [1] },
    });
    assert.deepEqual([...one.semanticFaces!.second!], [4, 5, 6, 7]);
    const two = refineSubdivisionCage({
      cage: cube(),
      levels: 2,
      semanticCageFaces: { second: [1] },
    });
    assert.equal(two.semanticFaces!.second!.length, 16);
    assert.equal(two.semanticFaces!.second![0], 16);

    assert.throws(
      () => refineSubdivisionCage({ cage: cube(), levels: 0 }),
      /levels must be at least 1/,
    );
    assert.throws(
      () =>
        refineSubdivisionCage({
          cage: cube(),
          levels: 1,
          semanticCageLoops: { diagonal: [0, 7] },
        }),
      /not joined by a cage edge/,
    );
    assert.throws(
      () =>
        refineSubdivisionCage({
          cage: cube(),
          levels: 1,
          semanticCageFaces: { bad: [6] },
        }),
      /unknown cage face 6/,
    );
  });

  test("reuses one creased table after a cage edit with exact limit positions", () => {
    const cage = cube(2.5);
    const table = refineSubdivisionCage({ cage, levels: 2 });
    const moved: IAutoMovieSubdivisionCage = {
      ...cage,
      positions: cage.positions.map((value: number, i: number): number =>
        i % 3 === 0 ? 1.3 * value + 0.1 : 0.9 * value,
      ),
    };
    const positions = new Float64Array(3 * table.refinedVertexCount);
    evaluateSubdivisionStencilTable(table, moved.positions, positions);
    const direct = subdivideSurface({ cage: moved, levels: 2 });
    near(positions, direct.limitPositions, 1e-10, "edited creased limit");
  });

  test("returns refined control positions when limit projection is disabled", () => {
    const cage = cube();
    const table = refineSubdivisionCage({
      cage,
      levels: 1,
      projectToLimit: false,
    });
    const positions = new Float64Array(3 * table.refinedVertexCount);
    evaluateSubdivisionStencilTable(table, CUBE_POSITIONS, positions);
    const surface = subdivideSurface({ cage, levels: 1 });
    near(positions, surface.positions, 1e-12, "refined controls");
  });

  test("compiles and evaluates a 6,000-quad cage at level two deterministically", () => {
    const columns: number = 60;
    const rows: number = 100;
    const positions: number[] = [];
    for (let j: number = 0; j <= rows; ++j)
      for (let i: number = 0; i <= columns; ++i)
        positions.push(i / columns, j / rows, Math.sin(i * 0.3) * 0.05);
    const faces: number[][] = [];
    for (let j: number = 0; j < rows; ++j)
      for (let i: number = 0; i < columns; ++i) {
        const a: number = j * (columns + 1) + i;
        const b: number = a + 1;
        const c: number = b + (columns + 1);
        const d: number = a + (columns + 1);
        faces.push([a, b, c, d]);
      }
    const table = refineSubdivisionCage({
      cage: { positions, faces },
      levels: 2,
      projectToLimit: true,
    });
    assert.ok(table.refinedVertexCount >= 80_000 && table.refinedVertexCount <= 110_000);
    const cage = Float64Array.from(positions);
    const out = new Float64Array(3 * table.refinedVertexCount);
    const normals = new Float64Array(3 * table.refinedVertexCount);
    const repeated = new Float64Array(3 * table.refinedVertexCount);
    evaluateSubdivisionStencilTable(table, cage, out, normals);
    evaluateSubdivisionStencilTable(table, cage, repeated);
    for (let i: number = 0; i < out.length; ++i)
      assert.ok(Number.isFinite(out[i]));
    for (let i: number = 0; i < normals.length; i += 3)
      assert.ok(
        Math.abs(Math.hypot(normals[i]!, normals[i + 1]!, normals[i + 2]!) - 1) <= 1e-12,
      );
    near(repeated, out.slice(0, repeated.length), 0, "repeated large cage");
  });
});
