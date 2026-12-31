import type { IAutoMovieEnvironmentTerrain, IAutoMovieHeightRule } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { prepareAxisAngle } from "../rotation/quaternion";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import { digestTestContent } from "../test/model/digestTestContent";
import type { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentGround } from "./environmentGround";
import { environmentLayout } from "./environmentLayout";
import { prepareSupportProbes } from "./prepareSupportProbes";
import { walkableGroups } from "./walkableGroups";
import { terrainPlane } from "./terrainPlane";
import { terrainWay } from "./terrainWay";

const M: number = powerOfTwo(53);

function place(relief: IAutoMovieEnvironmentTerrain["relief"], y: number = 1) {
  const faults: EnvironmentFault[] = [];
  const state = environmentLayout(
    {
      scope: [],
      models: { next: new Map() },
      source: {
        type: "environment",
        id: "ridge",
        entries: [{
          type: "place",
          id: "land",
          place: { offset: { x: 1, y, z: 1 } },
          content: {
            type: "terrain", width: 4, depth: 4, tolerance: 0.2,
            finish: { color: "#667755" }, relief,
          },
        }],
      },
    },
    digestTestContent,
    (fault) => { faults.push(fault); },
  );
  return { rule: state.terrain[0]!.rule, faults };
}

const finish = { color: "#778866" };
const grade = { cut: 1, fill: 1 };
function parcel(features: Partial<IAutoMovieEnvironmentTerrain>, angle: number = 0) {
  const faults: EnvironmentFault[] = [];
  const frame = { position: { x: 0, y: 0, z: 0 }, rotation: prepareAxisAngle({ x: 0, y: 1, z: 0 })(angle) };
  const state = environmentLayout({ scope: [], models: { next: new Map() },
    source: { type: "environment", id: "yard", entries: [{
      type: "place", id: "land", place: { turn: frame.rotation },
      content: { type: "terrain", width: 10, depth: 10, tolerance: 0.01, finish, relief: { type: "plane" }, ...features },
    }] } }, digestTestContent, (fault) => faults.push(fault));
  const read = environmentGround(state.patches, new Set(["yard/land"]));
  return { state, faults, frame, at: (x: number, z: number) => read({ spaceId: "yard/land", x, z }) };
}

describe("terrainPatches", () => {
  test("keeps a finished path from filling a pit", () => {
    for (const paint of [false, true, false]) {
      const { at, faults } = parcel({
        holes: [{ id: "pit", outline: { type: "rectangle", x: 1, z: 1, width: 1, depth: 1 } }],
        paths: [{ id: "walk", grade, width: 0.5, ...(paint ? { finish } : {}),
          points: [{ type: "local", x: 0.5, z: 1.5 }, { type: "local", x: 4, z: 1.5 }] }],
      });
      assert.ok(faults.some((f) => f.message.includes("crosses holes/pit")));
      assert.equal(at(1.5, 1.5), null);
      assert.equal(at(3, 1.5)?.height, 0);
    }
  });

  test("omits a crossing channel before grading the ground", () => {
    const { state, at, faults } = parcel({ streams: [{
      id: "loop", width: 0.4, grade, finish,
      points: [[2, 2], [8, 8], [2, 8], [8, 2]].map(([x, z]) => ({ type: "local", x: x!, z: z!, height: -0.5 })),
    }] });
    assert.ok(faults.some((f) => f.segments.includes("loop")));
    assert.equal(at(3, 3)?.height, 0);
    assert.deepEqual(state.terrain[0]!.rule.beds, []);
    assert.deepEqual(state.terrain[0]!.faces, []);
  });

  test("turns a triangular pad around its local anchor", () => {
    for (const angle of [0, 45, -45, 90, 0]) {
      const { state, frame } = parcel({ pads: [{ id: "triangle", grade, area: {
        type: "outline", outline: { type: "polygon", vertices: [{ x: 0, z: 0 }, { x: 4, z: 0 }, { x: 0, z: 2 }] },
      } }] }, angle);
      const expected = preparePoint(frame)({ x: 2, y: 0, z: 1 });
      const point = state.anchors.find((a) => a.path.at(-1) === "triangle")!.frame.position;
      assert.ok(Math.abs(point.x - expected.x) + Math.abs(point.z - expected.z) < 1e-12);
    }
  });

  test("keeps an island and the finish on the left component", () => {
    const { state, at } = parcel({
      water: [{ id: "pond", height: 0, grade, finish, outline: { type: "polygon",
        vertices: [{ x: 1, z: 1 }, { x: 4, z: 1 }, { x: 4, z: 4 }, { x: 1, z: 4 }],
        holes: [[{ x: 2, z: 2 }, { x: 2, z: 3 }, { x: 3, z: 3 }, { x: 3, z: 2 }]],
      } }],
      holes: [{ id: "split", outline: { type: "rectangle", x: 5, z: 0, width: 1, depth: 10 } }],
      regions: [{ id: "paint", finish, outline: { type: "rectangle", x: 1, z: 5, width: 3, depth: 2 } }],
    });
    assert.equal(at(1.5, 1.5), null);
    assert.equal(at(2.5, 2.5)?.height, 0);
    const groups = walkableGroups(state.patches);
    assert.equal(groups.flatMap((g) => g.seams).filter((s) => s.surfaces[1].includes("paint")).length, 1);
  });

  test("detects conflicting grades inside the pad margins", () => {
    for (const angle of [0, 45]) for (const [gap, height, count] of [[1.5, 0.25, 1], [2.5, 0.25, 0], [1.5, 0, 0]] as const) {
      const { faults } = parcel({ pads: [1, 3 + gap].map((x, i) => ({
        id: String(i), grade: { ...grade, margin: 1 }, height: { type: "local", height: i * height },
        area: { type: "outline", outline: { type: "rectangle", x, z: 2, width: 2, depth: 2 } },
      })) }, angle);
      assert.equal(faults.filter((f) => f.message.includes("Grades")).length, count);
    }
  });

  test("measures support above an interior terrain peak and a bilinear edge", () => {
    const grid = { minX: 0, maxX: 8, minZ: 0, maxZ: 8, cols: 5, rows: 5,
      heights: Array.from({ length: 25 }, (_, i) => Number(i === 12)) };
    for (const pit of [false, true, false]) {
      const { state } = parcel({ width: 8, depth: 8, relief: { type: "shaped", grid },
        holes: pit ? [{ id: "pit", outline: { type: "rectangle", x: 3, z: 3, width: 2, depth: 2 } }] : [] });
      const { support, rule } = state.patches[0]!;
      const probes = prepareSupportProbes(support.boundary, support.holes, rule);
      const sample = prepareGroundRule(rule);
      for (const y of [1, 0.75, 1.25]) {
        const points = probes({ min: { x: 1, y, z: 1 }, max: { x: 7, y: 2, z: 7 } });
        assert.equal(y - Math.max(...points.map((p) => sample.height(p.x, p.z))), y - (pit ? 0.5 : 1));
      }
    }
    const field: IAutoMovieHeightRule.IHeightfield = { kind: "heightfield", columns: 2, rows: 2, originX: 0, originZ: 0,
      spacingX: 1, spacingZ: 1, samples: [0, 0, 0, 1] };
    const a = { x: 0, y: 0, z: 0 };
    const points = prepareSupportProbes([a, { ...a, x: 1 }, { ...a, z: 1 }], [], field)(
      { min: a, max: { x: 1, y: 1, z: 1 } });
    assert.equal(Math.max(...points.map((p) => p.x * p.z)), 0.25);
  });
  test("terrain and shaped bases preserve the placed height in the stored intercept", () => {
    const base = { type: "plane", risePerX: -M, risePerZ: M } as const;
    for (const source of [base, { type: "shaped", base }] as const) {
      const { rule, faults } = place(source);
      assert.deepEqual(faults, []);
      const relief = rule.relief.kind === "shaped" ? rule.relief.base : rule.relief;
      assert.deepEqual(relief, { kind: "plane", slopeX: -M, slopeZ: M, originHeight: 1 });
      assert.equal(prepareGroundRule(rule).height(1, 1), 1);
    }
  });

  test("the local offset is not rounded away before conversion to the world origin", () => {
    const { rule, faults } = place({ type: "plane", height: 1, risePerX: M }, M);
    assert.deepEqual(faults, []);
    assert.equal(prepareGroundRule(rule).height(0, 1), 1);
  });

  test("an unrepresentable intercept reports its shift where the relief was declared", () => {
    const { rule, faults } = place({ type: "plane", risePerX: 2 * M });
    assert.equal(prepareGroundRule(rule).height(1, 1), 0);
    assert.equal(faults.length, 1);
    assert.deepEqual(faults[0]!.segments.slice(-2), ["content", "relief"]);
    assert.match(faults[0]!.message, /shifts its height by -1 m/);
  });

  test("a shift at tolerance is accepted and only the final intercept can overflow", () => {
    const anchor = { x: 2, y: 1, z: 2 };
    const report = (reason: string): never => assert.fail(reason);
    const largest = Number.MAX_VALUE;
    assert.equal(terrainPlane(anchor, 0, M, 0, 1, report).originHeight, -2 * M);
    assert.equal(terrainPlane(anchor, 0, largest, -largest, 1, report).originHeight, 1);
    assert.throws(() => terrainPlane(anchor, 0, largest, 0, 1, report), RangeError);
  });

  test("the path leg records its start height before either grade product can erase it", () => {
    const beds: IAutoMovieHeightRule.IPlane[] = [];
    terrainWay(
      "land",
      { id: "rise", width: 1, grade: { cut: 8 * M, fill: 8 * M } },
      [{ x: 1, y: 1, z: 1 }, { x: 0, y: 4 * M, z: 2 }],
      (_, plane) => { beds.push(plane); },
      () => undefined,
      (reason) => assert.fail(reason),
      0.2,
    );
    assert.equal(beds.length, 1);
    assert.equal(beds[0]!.slopeX, -beds[0]!.slopeZ);
    assert.ok(beds[0]!.slopeZ > M);
    assert.equal(beds[0]!.originHeight, 1);
    assert.equal(prepareGroundRule(beds[0]!).height(1, 1), 1);
  });

  test("prunes finish overlay scans in walkableGroups and disjoint holes in terrainPatches", () => {
    const N = 24;
    let finishEntryReads = 0;
    let finishPointReads = 0;
    const patches: IEnvironmentState.IPatch[] = [];
    for (let i = 0; i < N; ++i) {
      const x0 = i * 4;
      patches.push({
        walkable: true,
        finish: false,
        rule: { kind: "constant" as const, value: 0 },
        support: {
          entryId: "yard/land",
          spaceId: "yard/land",
          surfaceId: `yard/land/tile-${i}`,
          kind: "floor" as const,
          availableStart: null,
          material: null,
          load: null,
          pressure: null,
          acoustic: null,
          boundary: [
            { x: x0, y: 0, z: 0 },
            { x: x0 + 4, y: 0, z: 0 },
            { x: x0 + 4, y: 0, z: 4 },
            { x: x0, y: 0, z: 4 },
          ],
          holes: [],
        },
      });
      const finishBoundary = [
        { x: x0 + 1, y: 0, z: 1 },
        { x: x0 + 3, y: 0, z: 1 },
        { x: x0 + 3, y: 0, z: 3 },
        { x: x0 + 1, y: 0, z: 3 },
      ].map((pt) => ({
        get x() { ++finishPointReads; return pt.x; },
        y: pt.y,
        z: pt.z,
      }));
      patches.push({
        walkable: true,
        finish: true,
        rule: { kind: "constant" as const, value: 0 },
        support: {
          get entryId() { ++finishEntryReads; return "yard/land"; },
          spaceId: "yard/land",
          surfaceId: `yard/land/finish-${i}`,
          kind: "floor" as const,
          availableStart: null,
          material: null,
          load: null,
          pressure: null,
          acoustic: null,
          boundary: finishBoundary,
          holes: [],
        },
      });
    }
    const groups = walkableGroups(patches);
    assert.equal(groups.length, 1);
    assert.equal(groups[0]!.seams.length, (N - 1) + N);
    assert.equal(groups[0]!.height(N * 4 - 2, 2), 0);
    // Pre-grouped finishes + AABB pre-rejection keep entryId and point reads linear in N, not O(N^2).
    assert.ok(finishEntryReads <= N * 2, `Expected O(N) finish entryId reads, got ${finishEntryReads}`);
    assert.ok(finishPointReads <= N * 24, `Expected O(N) finish point reads, got ${finishPointReads}`);

    // Disjoint terrain holes and regions preserve exact ground height and exclusions.
    const { state, at } = parcel({
      holes: Array.from({ length: 8 }, (_, i) => ({
        id: `h${i}`,
        outline: { type: "rectangle", x: 0.5 + i * 1.1, z: 0.5, width: 0.6, depth: 0.6 },
      })),
      regions: Array.from({ length: 8 }, (_, i) => ({
        id: `r${i}`,
        finish,
        outline: { type: "rectangle", x: 0.5 + i * 1.1, z: 5, width: 0.6, depth: 1 },
      })),
    });
    assert.equal(state.terrain[0]!.faces.length, 16);
    assert.equal(at(0.8, 0.8), null);
    assert.equal(at(0.8, 5.5)?.surfaceId, "yard/land/regions/r0");
  });
});
