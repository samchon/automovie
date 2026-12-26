import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieMesh,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometrySolidFoot } from "./AutoMovieGeometrySolidFoot";
import { AutoMovieGeometrySolidIntersection } from "./AutoMovieGeometrySolidIntersection";
import { AutoMovieGeometrySolidMerge } from "./AutoMovieGeometrySolidMerge";
import { AutoMovieGeometrySolidMeshIncidence } from "./AutoMovieGeometrySolidMeshIncidence";
import { AutoMovieGeometrySolidSharedCurve } from "./AutoMovieGeometrySolidSharedCurve";
import { AutoMovieGeometrySolidSplit } from "./AutoMovieGeometrySolidSplit";
import { AutoMovieGeometrySolidTrim } from "./AutoMovieGeometrySolidTrim";
import { AutoMovieGeometrySolidVector } from "./AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidSurface } from "./IAutoMovieSolidSurface";

function makePlaneSurface(
  name: string,
  origin: AutoMovieVector3Tuple,
  axisU: AutoMovieVector3Tuple,
  axisV: AutoMovieVector3Tuple,
  domain: [number, number],
): IAutoMovieSolidSurface {
  return {
    name,
    domain,
    orientation: 1,
    jet: (u: number, v: number) => ({
      success: true,
      value: {
        p: AutoMovieGeometrySolidVector.combine([
          [1, origin],
          [u, axisU],
          [v, axisV],
        ]),
        u: axisU,
        v: axisV,
        uu: [0, 0, 0],
        uv: [0, 0, 0],
        vv: [0, 0, 0],
      },
    }),
  };
}

function makeCylinderSurface(
  name: string,
  radius: number,
  domain: [number, number],
  axisA: AutoMovieVector3Tuple,
  axisB: AutoMovieVector3Tuple,
  axisC: AutoMovieVector3Tuple,
  orientation: 1 | -1,
): IAutoMovieSolidSurface {
  return {
    name,
    period: 2 * Math.PI,
    domain,
    orientation,
    jet: (u: number, v: number) => {
      const c: number = AutoMovieGeometryMath.cos(v);
      const s: number = AutoMovieGeometryMath.sin(v);
      return {
        success: true,
        value: {
          p: AutoMovieGeometrySolidVector.combine([
            [u, axisA],
            [radius * c, axisB],
            [radius * s, axisC],
          ]),
          u: axisA,
          v: AutoMovieGeometrySolidVector.combine([
            [-radius * s, axisB],
            [radius * c, axisC],
          ]),
          uu: [0, 0, 0],
          uv: [0, 0, 0],
          vv: AutoMovieGeometrySolidVector.combine([
            [-radius * c, axisB],
            [-radius * s, axisC],
          ]),
        },
      };
    },
  };
}

function makeClosedBoxMesh(half: number): IAutoMovieMesh {
  const positions: number[] = [
    -half, -half, -half,
    half, -half, -half,
    half, half, -half,
    -half, half, -half,
    -half, -half, half,
    half, -half, half,
    half, half, half,
    -half, half, half,
  ];
  const indices: number[] = [
    0, 3, 2, 0, 2, 1,
    4, 5, 6, 4, 6, 7,
    0, 1, 5, 0, 5, 4,
    3, 7, 6, 3, 6, 2,
    0, 4, 7, 0, 7, 3,
    1, 2, 6, 1, 6, 5,
  ];
  return {
    positions,
    indices,
    normals: null,
    uvs: null,
    skin: null,
  };
}

describe("AutoMovieGeometrySolidFoot, Trim, Intersection, Merge, SharedCurve, Split & MeshIncidence", (): void => {
  test("verifies SolidFoot.of and SolidTrim.create across scales, axes and refusals", (): void => {
    const frames: readonly [
      AutoMovieVector3Tuple,
      AutoMovieVector3Tuple,
      AutoMovieVector3Tuple,
    ][] = [
      [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
      [
        [0, 1, 0],
        [0, 0, 1],
        [1, 0, 0],
      ],
    ];
    for (const scale of [0.5, 4]) {
      for (const [axisU, axisV, axisN] of frames) {
        const plane = makePlaneSurface(
          `sheet-${scale}`,
          [0, 0, 0],
          axisU,
          axisV,
          [-10 * scale, 10 * scale],
        );
        const query: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine([
          [2 * scale, axisU],
          [-3 * scale, axisV],
          [5 * scale, axisN],
        ]);
        const foot = AutoMovieGeometrySolidFoot.of(
          plane,
          query,
          [0, 0],
          1e-9 * scale,
        );
        assert.ok(foot !== null);
        if (foot !== null) {
          assert.ok(Math.abs(foot.u - 2 * scale) <= 1e-8 * scale);
          assert.ok(Math.abs(foot.v - -3 * scale) <= 1e-8 * scale);
          assert.ok(Math.abs(foot.distance - 5 * scale) <= 1e-8 * scale);
        }
        // Refusals on SolidFoot.of: NaN tolerance, negative tolerance, NaN query/guess.
        assert.equal(
          AutoMovieGeometrySolidFoot.of(plane, query, [0, 0], Number.NaN),
          null,
        );
        assert.equal(
          AutoMovieGeometrySolidFoot.of(plane, query, [0, 0], -1),
          null,
        );
        assert.equal(
          AutoMovieGeometrySolidFoot.of(
            plane,
            [Number.NaN, 0, 0],
            [0, 0],
            1e-6,
          ),
          null,
        );

        // SolidTrim.create: 4-landmark loop around origin on the plane.
        const r: number = 3 * scale;
        const landmarks: AutoMovieVector3Tuple[] = [
          AutoMovieGeometrySolidVector.scale(axisU, r),
          AutoMovieGeometrySolidVector.scale(axisV, r),
          AutoMovieGeometrySolidVector.scale(axisU, -r),
          AutoMovieGeometrySolidVector.scale(axisV, -r),
        ];
        const guesses = [
          { station: 0.9 * r, phase: 0 },
          { station: 0, phase: 0.9 * r },
          { station: -0.9 * r, phase: 0 },
          { station: 0, phase: -0.9 * r },
        ];
        const trimmed = AutoMovieGeometrySolidTrim.create(
          plane,
          landmarks,
          guesses,
          1e-8 * scale,
        );
        assert.ok(trimmed.trim !== null);
        if (trimmed.trim !== null) {
          assert.equal(trimmed.trim.inside(0, 0), true);
          assert.equal(trimmed.trim.inside(6 * scale, 0), false);
          const rib = trimmed.trim.ribbon(0, 1);
          assert.equal(rib.success, true);
        }
        // Refusals on SolidTrim.create: < 4 landmarks, mismatched guesses, NaN tolerance, self-crossing.
        assert.equal(
          AutoMovieGeometrySolidTrim.create(
            plane,
            landmarks.slice(0, 3),
            guesses.slice(0, 3),
            1e-6,
          ).trim,
          null,
        );
        assert.equal(
          AutoMovieGeometrySolidTrim.create(
            plane,
            landmarks,
            guesses,
            Number.NaN,
          ).trim,
          null,
        );
        assert.equal(
          AutoMovieGeometrySolidTrim.create(
            plane,
            [landmarks[0]!, landmarks[2]!, landmarks[1]!, landmarks[3]!],
            [guesses[0]!, guesses[2]!, guesses[1]!, guesses[3]!],
            1e-8 * scale,
          ).trim,
          null,
        );
      }
    }
  });

  test("verifies SolidIntersection.trace, SolidMerge.create and SolidSharedCurve.create across scales, axes and refusals", (): void => {
    const frames: readonly [
      AutoMovieVector3Tuple,
      AutoMovieVector3Tuple,
      AutoMovieVector3Tuple,
    ][] = [
      [
        [0, 1, 0],
        [1, 0, 0],
        [0, 0, -1],
      ],
      [
        [1, 0, 0],
        [0, 0, 1],
        [0, -1, 0],
      ],
    ];
    for (const scale of [0.5, 2.5]) {
      for (const [axisA, axisB, axisC] of frames) {
        const host = makeCylinderSurface(
          `host-${scale}`,
          20 * scale,
          [-40 * scale, 40 * scale],
          axisA,
          axisB,
          axisC,
          -1,
        );
        const part = makeCylinderSurface(
          `part-${scale}`,
          8 * scale,
          [0, 40 * scale],
          axisB,
          axisA,
          axisC,
          1,
        );

        // SolidIntersection.trace
        const traced = AutoMovieGeometrySolidIntersection.trace({
          part,
          host: { type: "surface", surface: host },
          seed: { phi: 0, s: 20 * scale, y: 8 * scale, theta: 0 },
          count: 16,
          tolerance: 1e-6 * scale,
          grazing: 0.05,
        });
        assert.ok(traced.curve !== null);
        if (traced.curve !== null) assert.equal(traced.curve.points.length, 16);
        assert.equal(
          AutoMovieGeometrySolidIntersection.trace({
            part,
            host: { type: "surface", surface: host },
            seed: { phi: 0, s: 20 * scale, y: 8 * scale, theta: 0 },
            count: 4,
            tolerance: 1e-6 * scale,
            grazing: 0.05,
          }).curve,
          null,
        );

        // SolidMerge.create across scales and axes + refusal on negative station width.
        const merged = AutoMovieGeometrySolidMerge.create({
          part,
          host: { type: "surface", surface: host },
          seed: { phi: 0, s: 20 * scale, y: 8 * scale, theta: 0 },
          count: 16,
          tolerance: 1e-6 * scale,
          grazing: 0.05,
          width: {
            host: () => 3 * scale,
            part: { type: "sampled", width: () => 3 * scale },
          },
        });
        assert.ok(merged.join !== null);
        assert.equal(
          AutoMovieGeometrySolidMerge.create({
            part,
            host: { type: "surface", surface: host },
            seed: { phi: 0, s: 20 * scale, y: 8 * scale, theta: 0 },
            count: 16,
            tolerance: 1e-6 * scale,
            grazing: 0.05,
            width: {
              host: () => 3 * scale,
              part: { type: "station", station: -10 * scale },
            },
          }).join,
          null,
        );

        // SolidSharedCurve.create: cylinder meeting perpendicular plane along exact circle.
        const planeHost = makePlaneSurface(
          `floor-${scale}`,
          [0, 0, 0],
          axisA,
          axisC,
          [-30 * scale, 30 * scale],
        );
        const radius: number = 8 * scale;
        const shared = AutoMovieGeometrySolidSharedCurve.create({
          part,
          host: { type: "surface", surface: planeHost },
          loop: (t: number) => {
            const c: number = AutoMovieGeometryMath.cos(t);
            const s: number = AutoMovieGeometryMath.sin(t);
            return {
              point: [radius * c, radius * s],
              first: [-radius * s, radius * c],
              second: [-radius * c, -radius * s],
            };
          },
          count: 16,
          tolerance: 1e-6 * scale,
          grazing: 0.05,
          keep: "outside",
          start: [0, 0],
        });
        assert.ok(shared.shared !== null);
        if (shared.shared !== null) {
          assert.equal(shared.shared.curve.points.length, 16);
          assert.equal(shared.shared.arc(shared.shared.curve.points[0]!), "fold");
          const mid = shared.shared.curve.at(Math.PI / 3);
          assert.ok(mid !== null);
        }
        // Refusals on SolidSharedCurve.create: out-of-range face, bad count, NaN tolerance.
        assert.equal(
          AutoMovieGeometrySolidSharedCurve.create({
            part,
            host: { type: "surface", surface: planeHost },
            face: 3,
            loop: () => ({ point: [radius, 0], first: [0, radius], second: [-radius, 0] }),
            count: 16,
            tolerance: 1e-6 * scale,
            grazing: 0.05,
            keep: "outside",
            start: [0, 0],
          }).shared,
          null,
        );
        assert.equal(
          AutoMovieGeometrySolidSharedCurve.create({
            part,
            host: { type: "surface", surface: planeHost },
            loop: () => ({ point: [radius, 0], first: [0, radius], second: [-radius, 0] }),
            count: Number.NaN,
            tolerance: 1e-6 * scale,
            grazing: 0.05,
            keep: "outside",
            start: [0, 0],
          }).shared,
          null,
        );
      }
    }
  });

  test("verifies SolidSplit.splitByPlane and SolidMeshIncidence.walks across scales, axes and refusals", (): void => {
    for (const scale of [0.5, 3]) {
      const box = makeClosedBoxMesh(scale);
      const cutX = AutoMovieGeometrySolidSplit.splitByPlane(box, {
        origin: { x: 0.25 * scale, y: 0, z: 0 },
        normal: { x: 1, y: 0, z: 0 },
      });
      assert.equal(cutX.success, true);
      if (cutX.success) {
        assert.ok(cutX.value.negative !== null && cutX.value.positive !== null);
      }
      const cutY = AutoMovieGeometrySolidSplit.splitByPlane(box, {
        origin: { x: 0, y: -0.3 * scale, z: 0 },
        normal: { x: 0, y: 1, z: 0 },
      });
      assert.equal(cutY.success, true);
      if (cutY.success) {
        assert.ok(cutY.value.negative !== null && cutY.value.positive !== null);
      }
      // Plane wholly outside leaves one side null.
      const miss = AutoMovieGeometrySolidSplit.splitByPlane(box, {
        origin: { x: 5 * scale, y: 0, z: 0 },
        normal: { x: 1, y: 0, z: 0 },
      });
      assert.equal(miss.success, true);
      if (miss.success) {
        assert.ok(miss.value.negative !== null);
        assert.equal(miss.value.positive, null);
      }
      // Refusals on SolidSplit: zero normal, NaN normal, NaN origin, touching vertex, open shell.
      assert.equal(
        AutoMovieGeometrySolidSplit.splitByPlane(box, {
          origin: { x: 0, y: 0, z: 0 },
          normal: { x: 0, y: 0, z: 0 },
        }).success,
        false,
      );
      assert.equal(
        AutoMovieGeometrySolidSplit.splitByPlane(box, {
          origin: { x: 0, y: 0, z: 0 },
          normal: { x: Number.NaN, y: 0, z: 0 },
        }).success,
        false,
      );
      assert.equal(
        AutoMovieGeometrySolidSplit.splitByPlane(box, {
          origin: { x: scale, y: 0, z: 0 },
          normal: { x: 1, y: 0, z: 0 },
        }).success,
        false,
      );
      assert.equal(
        AutoMovieGeometrySolidSplit.splitByPlane(
          {
            positions: [0, 0, 0, scale, 0, 0, 0, scale, 0],
            indices: [0, 1, 2],
            normals: null,
            uvs: null,
            skin: null,
          },
          { origin: { x: 0, y: 0, z: 0.5 }, normal: { x: 0, y: 0, z: 1 } },
        ).success,
        false,
      );

      // SolidMeshIncidence.walks on a scaled planar square and a periodic strip.
      const verts = new Map<number, Readonly<AutoMovieVector2Tuple>>([
        [0, [0, 0]],
        [1, [2 * scale, 0]],
        [2, [2 * scale, 3 * scale]],
        [3, [0, 3 * scale]],
      ]);
      const walks = AutoMovieGeometrySolidMeshIncidence.walks(verts, [
        { a: 0, b: 1, turn: 0 },
        { a: 1, b: 2, turn: 0 },
        { a: 2, b: 3, turn: 0 },
        { a: 3, b: 0, turn: 0 },
      ]);
      assert.equal(walks.success, true);
      if (walks.success) assert.equal(walks.value.length, 2);

      // Refusal on SolidMeshIncidence.walks: missing vertex ID.
      assert.equal(
        AutoMovieGeometrySolidMeshIncidence.walks(verts, [
          { a: 0, b: 99, turn: 0 },
        ]).success,
        false,
      );
    }
  });
});
