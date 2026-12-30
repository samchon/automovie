import type {
  IAutoMovieCurveBoundary64,
  IAutoMovieCurveBoundaryEdge64,
  IAutoMovieCurveHierarchyFrame64,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryCurveAssembly64 } from "./AutoMovieGeometryCurveAssembly64";
import { AutoMovieGeometryCurveParentContext } from "./AutoMovieGeometryCurveParentContext";

describe("AutoMovieGeometryCurveParentContext and AutoMovieGeometryCurveAssembly64", (): void => {
  test("Share curve parent lookups and avoid redundant axis checks", () => {
    const costs = [1, 8, 16].map((n) => {
      let rows = 0;
      let reads = 0;
      let lookups = 0;
      const frame: IAutoMovieCurveHierarchyFrame64 = {
        bone: "measured", parent: null, translationMm: [1, 2, 3],
        get rotation() {
          ++rows;
          return [[0, -1, 0], [1, 0, 0], [0, 0, 1]] as const;
        },
      };
      const ctx = new AutoMovieGeometryCurveParentContext([frame], []);
      const vector = new Proxy([3, 4, 5] as const, {
        get(row, key, receiver) {
          if (key === "0" || key === "1" || key === "2") ++reads;
          return Reflect.get(row, key, receiver);
        },
      });
      const get = Map.prototype.get;
      try {
        Map.prototype.get = new Proxy(get, {
          apply(target, receiver, args) {
            if (args[0] === frame.bone) ++lookups;
            return Reflect.apply(target, receiver, args);
          },
        });
        for (let i = 0; i < n; ++i) {
          assert.deepEqual(ctx.inversePoint(frame.bone, vector), [2, -2, 2]);
          assert.deepEqual(ctx.inverseDirection(frame.bone, vector), [4, -3, 5]);
          assert.deepEqual(ctx.direction(frame.bone, vector), [-4, 3, 5]);
          assert.deepEqual(ctx.point(frame.bone, vector), [-3, 5, 8]);
        }
      } finally {
        Map.prototype.get = get;
      }
      assert.throws(() => ctx.inversePoint("missing", vector), /Unknown bone/);
      return [rows, reads, lookups];
    });
    assert.deepEqual(costs, [[1, 12, 4], [1, 96, 32], [1, 192, 64]]);
    let products = 0;
    const row = (values: [number, number, number]) => new Proxy(values, {
      get(target, key, receiver) {
        if (key === "0" || key === "1" || key === "2") ++products;
        return Reflect.get(target, key, receiver);
      },
    });
    const axis: IAutoMovieCurveHierarchyFrame64 = {
      bone: "root", parent: null, translationMm: [0, 0, 0],
      rotation: [row([1, 0, 0]), row([0, 1, 0]), row([0, 0, 1])],
    };
    const context = new AutoMovieGeometryCurveParentContext([axis], []);
    // Six dots read six components, the determinant fifteen, and the matrix nine.
    assert.ok(products <= 60);
    assert.deepEqual(context.inverseDirection("root", [-0, -0, -0]), [-0, -0, -0]);
    assert.deepEqual(context.inversePoint("root", [-0, -0, -0]), [-0, -0, -0]);
    let inversions = 0;
    class CustomContext extends AutoMovieGeometryCurveParentContext {
      public override inverseDirection(_bone: string, [x, y, z]: readonly [number, number, number]) {
        ++inversions;
        return [y, z, x] as const;
      }
    }
    const custom = new CustomContext([{ ...axis, translationMm: [1, 2, 3] }], []);
    for (let i = 0; i < 16; ++i)
      assert.deepEqual(custom.inversePoint("root", [3, 5, 7]), [3, 4, 2]);
    assert.equal(inversions, 16);
  });

  test("resolves hierarchical rigid frames, transforms points/directions, authenticates boundaries and assembles DAGs across scales", (): void => {
    for (const scale of [1e-2, 1, 1e2]) {
      const frames: readonly IAutoMovieCurveHierarchyFrame64[] = [
        {
          bone: "root",
          parent: null,
          // 90-degree rotation around Z: x -> y, y -> -x, z -> z
          rotation: [
            [0, -1, 0],
            [1, 0, 0],
            [0, 0, 1],
          ],
          translationMm: [10 * scale, -5 * scale, 2 * scale],
        },
        {
          bone: "child",
          parent: "root",
          rotation: [
            [1, 0, 0],
            [0, 0, -1],
            [0, 1, 0],
          ],
          translationMm: [3 * scale, 4 * scale, 0],
        },
      ];
      const edges: readonly IAutoMovieCurveBoundaryEdge64[] = [
        {
          id: "seam0",
          ownerRegion: "rA",
          ownerBone: "root",
          consumerRegion: "rB",
          consumerBone: "child",
        },
      ];

      const ctx = new AutoMovieGeometryCurveParentContext(frames, edges);
      const tol: number = 1e-11 * scale;

      // frame() returns independent copy.
      const fRoot = ctx.frame("root");
      assert.equal(fRoot.bone, "root");
      assert.equal(fRoot.parent, null);

      // direction / inverseDirection round-trip on both bones.
      for (const bone of ["root", "child"] as const) {
        const localDir = [1 * scale, -2 * scale, 3 * scale] as const;
        const worldDir = ctx.direction(bone, localDir);
        const backDir = ctx.inverseDirection(bone, worldDir);
        for (let k: number = 0; k < 3; ++k)
          assert.ok(Math.abs(backDir[k]! - localDir[k]!) <= tol);

        const localPt = [2 * scale, 5 * scale, -1 * scale] as const;
        const worldPt = ctx.point(bone, localPt);
        const backPt = ctx.inversePoint(bone, worldPt);
        for (let k: number = 0; k < 3; ++k)
          assert.ok(Math.abs(backPt[k]! - localPt[k]!) <= tol);
      }

      const boundary: IAutoMovieCurveBoundary64 = {
        id: "seam0",
        longitudinalUnit: "mm",
        longitudinalAxis: [0, 1, 0],
        section: {
          type: "cubicBezier",
          name: "seam0",
          unit: "mm",
          closed: true,
          phaseUnit: "turn",
          phaseIntervals: [1],
          spans: [
            [
              [scale, 0, 0],
              [scale, 0, scale],
              [-scale, 0, scale],
              [scale, 0, 0],
            ],
          ],
        },
        fullJ: [[[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]]],
      };
      const token = ctx.publish("rA", "root", boundary);
      const bound = ctx.bind("rB", "child", token);
      assert.equal(bound, token.value);
      assert.ok(Object.isFrozen(bound));

      // Repeated publish and wrong consumer throw.
      assert.throws(() => ctx.publish("rA", "root", boundary));
      assert.throws(() => ctx.bind("rA", "root", token));
      assert.throws(() => ctx.point("missing", [0, 0, 0]));
      assert.throws(() => ctx.direction("missing", [1, 0, 0]));
      assert.throws(() => ctx.inversePoint("missing", [0, 0, 0]));
      assert.throws(() => ctx.inverseDirection("missing", [1, 0, 0]));
      assert.throws(() => ctx.frame("missing"));

      // AutoMovieGeometryCurveAssembly64.generate executes owner before consumer.
      const order: string[] = [];
      const assembled = AutoMovieGeometryCurveAssembly64.generate({
        frames,
        edges,
        factories: [
          {
            region: "rB",
            construct(_owner, upstream) {
              order.push("rB");
              assert.ok(upstream.has("seam0"));
              return { boundaries: [] };
            },
          },
          {
            region: "rA",
            construct() {
              order.push("rA");
              return { boundaries: [{ bone: "root", value: boundary }] };
            },
          },
        ],
      });
      assert.deepEqual(order, ["rA", "rB"]);
      assert.equal(assembled.operators.get("seam0")?.value.id, "seam0");
    }

    // Reflected frames and cyclic assemblies throw.
    assert.throws(
      () =>
        new AutoMovieGeometryCurveParentContext(
          [
            {
              bone: "bad",
              parent: null,
              rotation: [
                [-1, 0, 0],
                [0, 1, 0],
                [0, 0, 1],
              ],
              translationMm: [0, 0, 0],
            },
          ],
          [],
        ),
    );
    assert.throws(() =>
      AutoMovieGeometryCurveAssembly64.generate({
        frames: [
          {
            bone: "b",
            parent: null,
            rotation: [
              [1, 0, 0],
              [0, 1, 0],
              [0, 0, 1],
            ],
            translationMm: [0, 0, 0],
          },
        ],
        edges: [
          { id: "e1", ownerRegion: "a", ownerBone: "b", consumerRegion: "b", consumerBone: "b" },
          { id: "e2", ownerRegion: "b", ownerBone: "b", consumerRegion: "a", consumerBone: "b" },
        ],
        factories: [
          { region: "a", construct: () => ({ boundaries: [] }) },
          { region: "b", construct: () => ({ boundaries: [] }) },
        ],
      }),
    );
  });

  test("rejects NaN frames/points, bounds deep-chain orthogonality, avoids redundant clones on publish/bind, and preserves edit/undo parity", (): void => {
    const idRot = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ] as const;

    // NaN translation and NaN rotation are refused during construction; NaN point is refused in point().
    assert.throws(
      () =>
        new AutoMovieGeometryCurveParentContext(
          [{ bone: "root", parent: null, rotation: idRot, translationMm: [Number.NaN, 0, 0] }],
          [],
        ),
      /finite/,
    );
    assert.throws(
      () =>
        new AutoMovieGeometryCurveParentContext(
          [
            {
              bone: "root",
              parent: null,
              rotation: [[Number.NaN, 0, 0], [0, 1, 0], [0, 0, 1]],
              translationMm: [0, 0, 0],
            },
          ],
          [],
        ),
      /orthonormal/,
    );
    const simple = new AutoMovieGeometryCurveParentContext(
      [{ bone: "root", parent: null, rotation: idRot, translationMm: [1, 2, 3] }],
      [],
    );
    assert.throws(() => simple.point("root", [Number.NaN, 0, 0]), /finite/);

    // Deep 16-bone rotated chain preserves bounded orthogonality drift and O(1) frame() lookups.
    const angle: number = Math.PI / 17;
    const c: number = Math.cos(angle);
    const s: number = Math.sin(angle);
    const stepRot = [
      [c, -s, 0],
      [s, c, 0],
      [0, 0, 1],
    ] as const;
    const makeChain = (shiftX: number): IAutoMovieCurveHierarchyFrame64[] =>
      Array.from({ length: 16 }, (_, i: number) => ({
        bone: `b${i}`,
        parent: i === 0 ? null : `b${i - 1}`,
        rotation: stepRot,
        translationMm: [i === 0 ? shiftX : 10, 0, 1] as const,
      }));
    const edge: IAutoMovieCurveBoundaryEdge64 = {
      id: "tip",
      ownerRegion: "r0",
      ownerBone: "b0",
      consumerRegion: "r1",
      consumerBone: "b15",
    };
    const chainCtx = new AutoMovieGeometryCurveParentContext(makeChain(0), [edge]);

    // frame() does 1 Map lookup per call and returns an isolated copy.
    const origGet = Map.prototype.get;
    let frameLookups: number = 0;
    try {
      Map.prototype.get = new Proxy(origGet, {
        apply(target, receiver, args) {
          if (args[0] === "b15") ++frameLookups;
          return Reflect.apply(target, receiver, args);
        },
      });
      for (let k: number = 0; k < 8; ++k) {
        const f = chainCtx.frame("b15");
        assert.equal(f.bone, "b15");
      }
    } finally {
      Map.prototype.get = origGet;
    }
    assert.equal(frameLookups, 8);
    const detached = chainCtx.frame("b15");
    const original = chainCtx.frame("b15");
    Reflect.set(detached.rotation[0], 0, 77);
    Reflect.set(detached.translationMm, 1, -77);
    assert.notDeepEqual(detached, original);
    assert.deepEqual(chainCtx.frame("b15"), original);

    // Transpose round-trip across 16 composed rotations stays tight.
    const probePt = [3, -4, 5] as const;
    const probeDir = [0.6, -0.8, 0] as const;
    const worldPt = chainCtx.point("b15", probePt);
    const backPt = chainCtx.inversePoint("b15", worldPt);
    const worldDir = chainCtx.direction("b15", probeDir);
    const backDir = chainCtx.inverseDirection("b15", worldDir);
    for (let k: number = 0; k < 3; ++k) {
      assert.ok(Math.abs(backPt[k]! - probePt[k]!) <= 1e-10);
      assert.ok(Math.abs(backDir[k]! - probeDir[k]!) <= 1e-12);
    }

    // publish() clones once only after validation; bind() performs zero cloning.
    const boundary: IAutoMovieCurveBoundary64 = {
      id: "tip",
      longitudinalUnit: "mm",
      longitudinalAxis: [0, 1, 0],
      section: {
        type: "cubicBezier",
        name: "tip",
        unit: "mm",
        closed: true,
        phaseUnit: "turn",
        phaseIntervals: [1],
        spans: [[[1, 0, 0], [1, 0, 1], [-1, 0, 1], [1, 0, 0]]],
      },
      fullJ: [[[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]]],
    };
    const origClone = globalThis.structuredClone;
    let cloneCalls: number = 0;
    try {
      globalThis.structuredClone = ((...args: Parameters<typeof origClone>) => {
        ++cloneCalls;
        return origClone(...args);
      }) as typeof origClone;
      assert.throws(() => chainCtx.publish("wrongRegion", "b0", boundary));
      assert.equal(cloneCalls, 0);
      const token = chainCtx.publish("r0", "b0", boundary);
      assert.equal(cloneCalls, 1);
      assert.throws(() => chainCtx.publish("r0", "b0", boundary));
      assert.equal(cloneCalls, 1);
      const bound1 = chainCtx.bind("r1", "b15", token);
      const bound2 = chainCtx.bind("r1", "b15", token);
      assert.equal(cloneCalls, 1);
      assert.equal(bound1, token.value);
      assert.equal(bound2, token.value);
    } finally {
      globalThis.structuredClone = origClone;
    }

    // Edit -> undo parity across fresh contexts.
    const editedCtx = new AutoMovieGeometryCurveParentContext(makeChain(25), [edge]);
    const restoredCtx = new AutoMovieGeometryCurveParentContext(makeChain(0), [edge]);
    const restored = restoredCtx.publish("r0", "b0", boundary);
    const value = restored.value.section.spans[0]![1][0];
    Reflect.set(boundary.section.spans[0]![1], 0, 123);
    assert.equal(restoredCtx.bind("r1", "b15", restored).section.spans[0]![1][0], value);
    const changed = editedCtx.publish("r0", "b0", boundary);
    assert.equal(editedCtx.bind("r1", "b15", changed).section.spans[0]![1][0], 123);
    Reflect.set(boundary.section.spans[0]![1], 0, value);
    const fresh = new AutoMovieGeometryCurveParentContext(makeChain(0), [edge]);
    const undo = fresh.publish("r0", "b0", boundary);
    assert.deepEqual(fresh.bind("r1", "b15", undo), restored.value);
    assert.throws(() => chainCtx.bind("r1", "b15", restored), /Stale/);
    assert.throws(() => editedCtx.bind("r1", "b15", restored), /Stale/);
    assert.notDeepEqual(editedCtx.point("b15", probePt), worldPt);
    assert.deepEqual(restoredCtx.frame("b15"), chainCtx.frame("b15"));
    assert.deepEqual(restoredCtx.point("b15", probePt), worldPt);
    assert.deepEqual(restoredCtx.direction("b15", probeDir), worldDir);
    assert.deepEqual(restoredCtx.inversePoint("b15", worldPt), backPt);
    assert.deepEqual(restoredCtx.inverseDirection("b15", worldDir), backDir);
  });
});
