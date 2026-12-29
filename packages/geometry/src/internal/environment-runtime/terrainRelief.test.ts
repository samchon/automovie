import type {
  IAutoMovieEnvironmentReliefShaped,
  IAutoMovieHeightRule,
  IAutoMovieRoutePlan,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { prepareGroundRelief } from "../graded-ground/prepareGroundRelief";
import { prepareGroundTriangles } from "../graded-ground/prepareGroundTriangles";
import { tessellateGround } from "../graded-ground/tessellateGround";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import { planRoute } from "../route-plan/planRoute";
import { digestTestContent } from "../test/model/digestTestContent";
import type { EnvironmentFault } from "./EnvironmentFault";
import { environmentGround } from "./environmentGround";
import { environmentLayout } from "./environmentLayout";
import { environmentScene } from "./environmentScene";
import { terrainDrawing } from "./terrainDrawing";

const WALKER: IAutoMovieRoutePlan.IBody = {
  shapes: [{
    id: "body",
    kind: "capsule",
    material: "body",
    radius: 0.25,
    halfLength: 0.6,
    transform: { position: { x: 0, y: 0.85, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  }],
  contacts: [{ x: 0, z: 0 }],
  turning: { radius: 0, courses: [0] },
  slope: 0.8,
  step: 0.25,
  gap: 0.2,
};

function layShapedTerrain(
  relief: IAutoMovieEnvironmentReliefShaped,
  options?: {
    readonly width?: number;
    readonly depth?: number;
    readonly seed?: number;
    readonly waterHeight?: number;
  },
) {
  const width: number = options?.width ?? 60;
  const depth: number = options?.depth ?? 60;
  const faults: EnvironmentFault[] = [];
  const state = environmentLayout(
    {
      scope: [],
      models: { next: new Map() },
      source: {
        type: "environment",
        id: "ridge",
        ...(options?.seed !== undefined ? { seed: options.seed } : {}),
        entries: [{
          type: "place",
          id: "land",
          content: {
            type: "terrain",
            width,
            depth,
            tolerance: 0.2,
            finish: { color: "#667755" },
            relief,
            ...(options?.waterHeight !== undefined
              ? {
                  water: [{
                    id: "basin",
                    height: options.waterHeight,
                    depth: 1.5,
                    grade: { cut: 1, fill: 1 },
                    finish: { color: "#225588" },
                    outline: { type: "rectangle", x: 2, z: 2, width: 6, depth: 6 },
                  }],
                }
              : {}),
          },
        }],
      },
    },
    digestTestContent,
    (fault) => { faults.push(fault); },
  );
  return { state, faults };
}

describe("terrainRelief C1", () => {
  it("keeps a named breakline on sloping ground", () => {
    const { state } = layShapedTerrain({ type: "shaped", base: { type: "plane", risePerX: 1 },
      lines: [{ points: [{ x: 4, y: 0 }, { x: 4, y: 8 }], height: 0, falloffWidth: 1 }],
    }, { width: 8, depth: 8 });
    const sample = environmentGround(state.patches, new Set(["ridge/land"]));
    const ridge = sample({ spaceId: "ridge/land", x: 4, z: 4 })!;
    assert.equal(ridge.height, 0);
    assert.equal(ridge.risePerX, null);
    assert.deepEqual(ridge.facets.map((f) => f.risePerX).sort((a, b) => a - b), [-4, 4]);
    const { triangles } = prepareGroundTriangles({ ...state.terrain[0]!.rule, tolerance: 0.01 });
    assert.equal(triangles.miss, null);
    assert.ok(triangles.corners.some((x, i) => i % 2 === 0 && x * triangles.cell === 4 &&
      triangles.corners[i + 1]! * triangles.cell === 4));
  });

  it("draws both sides of an off-lattice crest without refining distant ground", () => {
    for (const width of [1, 0.01]) {
      const { state } = layShapedTerrain({ type: "shaped", lines: [{
        points: [{ x: 3.7, y: 0 }, { x: 3.7, y: 8 }], height: 2, falloffWidth: width,
      }] }, { width: 8, depth: 8 });
      const rule = { ...state.terrain[0]!.rule, tolerance: 0.01 };
      const { triangles, ground } = prepareGroundTriangles(rule);
      assert.equal(triangles.miss, null);
      assert.equal(triangles.corners.length, 12);
      const mesh = tessellateGround(ground, triangles, [])[0]!;
      const normals = new Set<number>();
      for (let i = 0; i < mesh.positions.length; i += 3) {
        const x = mesh.positions[i]!;
        const expected = Math.max(0, 2 - Math.abs(x - 3.7) * 2 / width);
        assert.ok(Math.abs(mesh.positions[i + 1]! - expected) < 1e-10);
        if (Math.abs(x - 3.7) < 1e-12) {
          const climb = -mesh.normals![i]! / mesh.normals![i + 1]!;
          assert.ok(Math.abs(Math.abs(climb) - 2 / width) < 1e-10);
          normals.add(Math.sign(climb));
        }
      }
      assert.equal(normals.size, 2);
      for (let i = 0; i < mesh.indices.length; i += 3) {
        const [a, b, c] = mesh.indices.slice(i, i + 3).map((index) => index * 3);
        const x = (mesh.positions[a!]! + mesh.positions[b!]! + mesh.positions[c!]!) / 3;
        const h = (mesh.positions[a! + 1]! + mesh.positions[b! + 1]! + mesh.positions[c! + 1]!) / 3;
        assert.ok(Math.abs(h - Math.max(0, 2 - Math.abs(x - 3.7) * 2 / width)) < 1e-10);
      }
      assert.equal(prepareGroundRule(rule).sample(3.7, 4).normal, null);
      const sample = environmentGround(state.patches, new Set(["ridge/land"]));
      const crest = sample({ spaceId: "ridge/land", x: 3.7, z: 4 })!;
      assert.equal(crest.risePerX, null);
      assert.deepEqual(crest.facets.map((p) => p.risePerX).sort((a, b) => a - b),
        [-2 / width, 2 / width]);
    }
  });

  it("keeps competing targets and their analytic incident climbs", () => {
    const relief = prepareGroundRelief({ kind: "shaped", order: "noise-then-shapes",
      base: { kind: "plane", slopeX: 0, slopeZ: 0, originHeight: 0 },
      lines: [0, 0.5].map((x) => ({
        points: [{ x, z: 0 }, { x, z: 8 }], heights: [2 + x, 2 + x], falloffWidth: 1,
      })) });
    assert.equal(relief.at(0, 4).value, 2);
    assert.equal(relief.at(0.5, 4).value, 2.5);
    assert.equal(relief.at(0.25, 4).value, 0.75 * 2.25);
    const sides = relief.at(0, 4).sides!;
    assert.deepEqual(sides.map((s) => s.x).sort((a, b) => a - b), [-1.5, 1.5]);
    const dx = 1e-7;
    const actual = (relief.at(0.1 + dx, 4).value - relief.at(0.1 - dx, 4).value) / (2 * dx);
    assert.ok(Math.abs(actual - relief.at(0.1, 4).x) < 1e-7);
  });

  it("reports contradictory overlapping and self-crossing ridges", () => {
    const { faults } = layShapedTerrain({ type: "shaped", lines: [
      { points: [{ x: 0, y: 0 }, { x: 4, y: 4 }, { x: 0, y: 4 }, { x: 4, y: 0 }],
        height: [1, 1, 2, 2], falloffWidth: 1 },
      { points: [{ x: 1, y: 1 }, { x: 3, y: 3 }], height: 3, falloffWidth: 0.01 },
    ] });
    assert.ok(faults.some((f) => f.message.includes("0 (1 m) and 0 (2 m)")));
    assert.ok(faults.some((f) => f.message.includes("0 (1 m) and 1 (3 m)")));
  });

  it("counts remote segments inside one authored ridge", () => {
    for (const n of [20, 40]) {
      let reads = 0;
      const points = Array.from({ length: n + 1 }, (_, i) => ({ get x() { ++reads; return i * 10; }, z: 0 }));
      const relief = prepareGroundRelief({ kind: "shaped", order: "noise-then-shapes",
        base: { kind: "plane", slopeX: 0, slopeZ: 0, originHeight: 0 },
        lines: [{ points, heights: points.map(() => 2), falloffWidth: 1 }] });
      reads = 0;
      const slope = relief.at(5, 0.5);
      assert.equal(slope.value, 1);
      assert.equal(slope.z, -2);
      assert.ok(reads <= 8, String(reads));
      reads = 0;
      for (const point of points) void point.x;
      assert.ok(reads > 8);
    }
  });
  it("raises ground to authored lines", () => {
    // 1. Numerical acceptance: a cone 10 m high with base radius 20 m is exactly 7.5 m high at 5 m from its axis.
    const cone = layShapedTerrain({
      type: "shaped",
      lines: [{
        points: [{ x: 30, y: 30 }, { x: 30, y: 30 }],
        height: 10,
        falloffWidth: 20,
      }],
    });
    assert.deepEqual(cone.faults, []);
    const coneGround = environmentGround(cone.state.patches, new Set(["ridge/land"]));

    const apex = coneGround({ spaceId: "ridge/land", x: 30, z: 30 });
    assert.ok(apex !== null && Math.abs(apex.height - 10) <= 1e-12);
    for (const [dx, dz] of [[5, 0], [-5, 0], [0, 5], [3, 4]] as const) {
      const sample = coneGround({ spaceId: "ridge/land", x: 30 + dx, z: 30 + dz });
      assert.ok(sample !== null);
      assert.ok(
        Math.abs(sample.height - 7.5) <= 1e-12,
        `Expected 7.5 m at (${dx}, ${dz}), got ${sample.height}`,
      );
    }
    const edge = coneGround({ spaceId: "ridge/land", x: 50, z: 30 });
    assert.ok(edge !== null && Math.abs(edge.height) <= 1e-12);

    // 2. Contact, slope, routes, water level and drawing all read the same height rule.
    const drawn = terrainDrawing(cone.state.terrain[0]!);
    assert.ok(drawn.model.parts.length >= 1);
    const scene = environmentScene(cone.state, 0, new Map());
    const route = planRoute({
      scene,
      body: WALKER,
      from: { position: { x: 15, y: 2.5, z: 30 }, heading: 90 },
      to: { position: { x: 25, y: 7.5, z: 30 }, heading: 90 },
      spacing: 0.5,
      most: 256,
    });
    assert.equal(route.success, true);
    const endPos = route.value.pieces.at(-1)!.to.position;
    assert.ok(Math.abs(endPos.y - 7.5) <= 1e-6, `Route endpoint height ${endPos.y} != 7.5`);

    // 3. Two unlike subjects: (a) crater with stated rim and (b) mountain skyline profile + noise in stated order.
    const crater = layShapedTerrain(
      {
        type: "shaped",
        lines: [{
          points: [
            { x: 25, y: 25 },
            { x: 35, y: 25 },
            { x: 35, y: 35 },
            { x: 25, y: 35 },
          ],
          closed: true,
          height: 6,
          falloffWidth: 8,
        }],
        noise: { type: "noise", amplitude: 1.2, wavelength: 10, octaves: 2, roughness: 0.5 },
        order: "noise-then-shapes",
      },
      { seed: 42, waterHeight: 0.5 },
    );
    assert.deepEqual(crater.faults, []);
    const craterNoiseFirst = environmentGround(crater.state.patches, new Set(["ridge/land"]));
    // In noise-then-shapes, points directly on the rim hit the exact authored 6 m height.
    const onRim = craterNoiseFirst({ spaceId: "ridge/land", x: 30, z: 25 });
    assert.ok(onRim !== null && Math.abs(onRim.height - 6) <= 1e-9);

    const craterShapesFirst = layShapedTerrain(
      {
        type: "shaped",
        lines: [{
          points: [
            { x: 25, y: 25 },
            { x: 35, y: 25 },
            { x: 35, y: 35 },
            { x: 25, y: 35 },
          ],
          closed: true,
          height: 6,
          falloffWidth: 8,
        }],
        noise: { type: "noise", amplitude: 1.2, wavelength: 10, octaves: 2, roughness: 0.5 },
        order: "shapes-then-noise",
      },
      { seed: 42 },
    );
    const craterShapesFirstGround = environmentGround(craterShapesFirst.state.patches, new Set(["ridge/land"]));
    const onRimPerturbed = craterShapesFirstGround({ spaceId: "ridge/land", x: 30, z: 25 });
    assert.ok(onRimPerturbed !== null && Math.abs(onRimPerturbed.height - 6) > 1e-4);

    // 4. Diagnostics: crossing lines of different heights, uncovered parcel grid, and grid cell wider than rim width.
    const crossing = layShapedTerrain({
      type: "shaped",
      lines: [
        { points: [{ x: 10, y: 20 }, { x: 30, y: 20 }], height: 4, falloffWidth: 5 },
        { points: [{ x: 20, y: 10 }, { x: 20, y: 30 }], height: 8, falloffWidth: 5 },
      ],
    });
    assert.ok(
      crossing.faults.some((f) => f.message.includes("cross at (20.0000, 20.0000)") && f.message.includes("4 m") && f.message.includes("8 m")),
      `Expected crossing conflict, got: ${JSON.stringify(crossing.faults.map((f) => f.message))}`,
    );

    const coarsePartialGrid = layShapedTerrain({
      type: "shaped",
      lines: [{ points: [{ x: 10, y: 10 }, { x: 20, y: 10 }], height: 5, falloffWidth: 2 }],
      grid: {
        minX: 0,
        maxX: 30,
        minZ: 0,
        maxZ: 30,
        cols: 4, // spacing = 10 m > falloffWidth 2 m!
        rows: 4,
        heights: Array.from({ length: 16 }, () => 1),
      },
    });
    assert.ok(
      coarsePartialGrid.faults.some((f) => /uncovered/.test(f.message)),
      `Expected uncovered parcel report, got: ${JSON.stringify(coarsePartialGrid.faults.map((f) => f.message))}`,
    );
    assert.ok(
      coarsePartialGrid.faults.some((f) => f.message.includes("10 m") && f.message.includes("2 m")),
      `Expected grid spacing (10 m) vs rim width (2 m) report, got: ${JSON.stringify(coarsePartialGrid.faults.map((f) => f.message))}`,
    );

    // 5. Work proof: distant shapes read for one point stay constant when N=20 distant shapes become 2N=40.
    const counts: number[] = [];
    for (const distantCount of [20, 40]) {
      let readCount: number = 0;
      const lines: IAutoMovieHeightRule.IShapedLine[] = [
        { points: [{ x: 5, z: 5 }, { x: 5, z: 5 }], heights: [10, 10], falloffWidth: 10 },
        ...Array.from({ length: distantCount }, (_, idx) => ({
          points: [{ x: 100 + idx * 30, z: 100 }, { x: 105 + idx * 30, z: 100 }],
          heights: [6, 6],
          falloffWidth: 5,
        })),
      ];
      const relief: IAutoMovieHeightRule.IShaped = {
        kind: "shaped",
        base: { kind: "plane", originHeight: 0, slopeX: 0, slopeZ: 0 },
        lines,
        order: "shapes-then-noise",
      };
      const prepared = prepareGroundRelief(relief, () => { ++readCount; });
      const sample = prepared.at(8, 5);
      assert.ok(Math.abs(sample.value - 7) <= 1e-12);
      counts.push(readCount);
    }
    assert.deepEqual(counts, [1, 1]);
  });
});
