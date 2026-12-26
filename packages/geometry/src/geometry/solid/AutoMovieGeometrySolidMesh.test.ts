import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { refuseGeometry } from "../../internal/geometry-result/refuseGeometry";
import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometrySolidMesh } from "./AutoMovieGeometrySolidMesh";
import { AutoMovieGeometrySolidMeshAuthorities } from "./AutoMovieGeometrySolidMeshAuthorities";
import { AutoMovieGeometrySolidMeshWrite } from "./AutoMovieGeometrySolidMeshWrite";
import { AutoMovieGeometrySolidVector } from "./AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidMesh } from "./IAutoMovieSolidMesh";
import type { IAutoMovieSolidSurface } from "./IAutoMovieSolidSurface";

function makeFlatFace(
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

function makePeriodicCylinder(
  name: string,
  radius: number,
  domain: [number, number],
  axisA: AutoMovieVector3Tuple,
  axisB: AutoMovieVector3Tuple,
  axisC: AutoMovieVector3Tuple,
): IAutoMovieSolidSurface {
  return {
    name,
    period: 2 * Math.PI,
    domain,
    orientation: -1,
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

describe("AutoMovieGeometrySolidMesh & SolidMeshAuthorities", (): void => {
  test("replays the owner point at a singular end with the original receiver and findings", () => {
    for (const size of [0.125, 8])
      for (const axis of [0, 2]) {
        const mesh = AutoMovieGeometrySolidMesh.create();
        const end = refuseGeometry("surface", "No jet at the tip.");
        const outside = refuseGeometry("surface", "Outside the retained end.");
        const calls: [number, number][] = [];
        let jets = 0;
        const tip: IAutoMovieSolidSurface = {
          name: "tip",
          orientation: 1,
          domain: [0, size],
          point(u, v) {
            assert.equal(this, tip);
            calls.push([u, v]);
            if (u < 0) return outside;
            return { success: true, value: axis === 0 ? [size, u, v] : [v, u, size] };
          },
          jet() {
            ++jets;
            return end;
          },
        };
        const owner = AutoMovieGeometrySolidMeshWrite.owner(mesh, tip);
        const vertex = AutoMovieGeometrySolidMeshWrite.vertex(mesh, [0, 0, 0], owner, 0, -size);
        assert.deepEqual(AutoMovieGeometrySolidMesh.evaluate(mesh, vertex), {
          success: true, value: axis === 0 ? [size, 0, -size] : [-size, 0, size],
        });
        assert.equal(mesh.owners[owner]!.point(-size, 0), outside);
        assert.deepEqual(calls, [[0, -size], [-size, 0]]);
        assert.equal(jets, 0);
        const bare = AutoMovieGeometrySolidMeshWrite.owner(mesh, {
          name: "ordinary",
          orientation: -1,
          jet: tip.jet,
        });
        assert.equal(mesh.owners[bare]!.point(0, -size), end);
        assert.equal(jets, 1);
      }
  });

  test("verifies SolidMesh.create, face and evaluate across scales, axes and refusals", (): void => {
    const empty = AutoMovieGeometrySolidMesh.create();
    assert.equal(empty.positions.length, 0);
    assert.equal(empty.indices.length, 0);
    assert.equal(empty.owners.length, 0);
    // Refusals on evaluate: out-of-range, negative, NaN, fractional.
    assert.equal(AutoMovieGeometrySolidMesh.evaluate(empty, 0).success, false);
    assert.equal(AutoMovieGeometrySolidMesh.evaluate(empty, -1).success, false);
    assert.equal(AutoMovieGeometrySolidMesh.evaluate(empty, Number.NaN).success, false);
    assert.equal(AutoMovieGeometrySolidMesh.evaluate(empty, 0.5).success, false);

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
        [0, 0, 1],
        [1, 0, 0],
        [0, 1, 0],
      ],
    ];
    for (const scale of [0.5, 4]) {
      for (const [axisA, axisB, axisC] of frames) {
        const mesh = AutoMovieGeometrySolidMesh.create();
        const flat = makeFlatFace(
          `flat-${scale}`,
          [scale, -scale, 0],
          axisA,
          axisB,
          [0, 4 * scale],
        );
        const flatResult = AutoMovieGeometrySolidMesh.face(mesh, {
          surface: flat,
          stations: [0, 2 * scale, 4 * scale],
          phases: [0, 2 * scale, 4 * scale],
          loops: [],
        });
        assert.equal(flatResult.success, true);
        assert.ok(mesh.indices.length > 0);
        // Replay vertex 0 through its registered owner.
        const replay = AutoMovieGeometrySolidMesh.evaluate(mesh, 0);
        assert.equal(replay.success, true);
        if (replay.success) {
          for (let i: number = 0; i < 3; ++i)
            assert.ok(Math.abs(replay.value[i]! - mesh.positions[i]!) <= 1e-10 * scale);
        }

        // Periodic cylindrical face.
        const cylMesh = AutoMovieGeometrySolidMesh.create();
        const cyl = makePeriodicCylinder(
          `cyl-${scale}`,
          3 * scale,
          [0, 6 * scale],
          axisA,
          axisB,
          axisC,
        );
        const cylResult = AutoMovieGeometrySolidMesh.face(cylMesh, {
          surface: cyl,
          stations: [0, 3 * scale, 6 * scale],
          phases: [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2],
          loops: [],
        });
        assert.equal(cylResult.success, true);
        assert.ok(cylMesh.indices.length > 0);
        assert.equal(AutoMovieGeometrySolidMesh.evaluate(cylMesh, 0).success, true);
      }
    }

    // Refusal on face: invalid authoritative trim loop vertex ID.
    const badMesh = AutoMovieGeometrySolidMesh.create();
    const badFace = makeFlatFace("bad", [0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 2]);
    assert.equal(
      AutoMovieGeometrySolidMesh.face(badMesh, {
        surface: badFace,
        stations: [0, 2],
        phases: [0, 2],
        loops: [
          {
            kind: "hole",
            vertices: [99, 100, 101],
            chart: [
              [0.5, 0.5],
              [1.5, 0.5],
              [1, 1.5],
            ],
          },
        ],
      }).success,
      false,
    );
  });

  test("verifies SolidMeshAuthorities.consumedByCell, collect and domainSegments across scales and refusals", (): void => {
    for (const scale of [0.25, 5]) {
      const uCell: readonly [number, number] = [2 * scale, 4 * scale];
      const vCell: readonly [number, number] = [-3 * scale, scale];
      // Exact vertical side, exact horizontal side, and corner contact are consumed.
      assert.equal(
        AutoMovieGeometrySolidMeshAuthorities.consumedByCell(
          [2 * scale, -3 * scale],
          [2 * scale, scale],
          uCell,
          vCell,
        ),
        true,
      );
      assert.equal(
        AutoMovieGeometrySolidMeshAuthorities.consumedByCell(
          [2 * scale, scale],
          [4 * scale, scale],
          uCell,
          vCell,
        ),
        true,
      );
      assert.equal(
        AutoMovieGeometrySolidMeshAuthorities.consumedByCell(
          [4 * scale, scale],
          [6 * scale, 2 * scale],
          uCell,
          vCell,
        ),
        true,
      );
      // Interior diagonal is not consumed.
      assert.equal(
        AutoMovieGeometrySolidMeshAuthorities.consumedByCell(
          [2.5 * scale, -2 * scale],
          [3.5 * scale, 0],
          uCell,
          vCell,
        ),
        false,
      );

      // Build mesh with 4 authoritative vertices for non-periodic & periodic loops.
      const mesh = AutoMovieGeometrySolidMesh.create();
      const flat = makeFlatFace("rect", [0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 4 * scale]);
      const owner = AutoMovieGeometrySolidMeshWrite.owner(mesh, flat);
      const pts: readonly [number, number][] = [
        [0, 0],
        [4 * scale, 0],
        [4 * scale, 2 * scale],
        [0, 2 * scale],
      ];
      const ids: number[] = pts.map(([u, v]) =>
        AutoMovieGeometrySolidMeshWrite.vertex(mesh, [u, v, 0], owner, u, v),
      );

      const chart = new Map<number, readonly [number, number]>();
      const collected = AutoMovieGeometrySolidMeshAuthorities.collect(
        mesh,
        [{ kind: "island", vertices: ids, chart: pts.map(([u, v]) => [u, v]) }],
        chart,
        undefined,
      );
      assert.equal(collected.success, true);
      if (collected.success) assert.equal(collected.value.length, 4);

      // domainSegments on rectangle perimeter.
      const domainChart = new Map<number, readonly [number, number]>();
      const faceInput: IAutoMovieSolidMesh.IFace = {
        surface: flat,
        stations: [0, 4 * scale],
        phases: [0, 2 * scale],
        loops: [],
        domainLoops: [
          { kind: "island", vertices: ids, chart: pts.map(([u, v]) => [u, v]) },
        ],
      };
      const domSegs = AutoMovieGeometrySolidMeshAuthorities.domainSegments(
        mesh,
        faceInput,
        domainChart,
        undefined,
      );
      assert.equal(domSegs.success, true);
      if (domSegs.success) assert.equal(domSegs.value.length, 4);

      // Periodic winding start loop.
      const pChart = new Map<number, readonly [number, number]>();
      const period: number = 2 * Math.PI;
      const pCollected = AutoMovieGeometrySolidMeshAuthorities.collect(
        mesh,
        [
          {
            kind: "start",
            vertices: ids,
            chart: [
              [0, 0],
              [0, Math.PI / 2],
              [0, Math.PI],
              [0, (3 * Math.PI) / 2],
            ],
          },
        ],
        pChart,
        period,
      );
      assert.equal(pCollected.success, true);

      // Refusals: NaN/fractional vertex ID, non-finite chart coord, non-positive period, interior crossing.
      assert.equal(
        AutoMovieGeometrySolidMeshAuthorities.collect(
          mesh,
          [{ kind: "island", vertices: [Number.NaN, 1, 2], chart: [[0, 0], [1, 0], [0, 1]] }],
          new Map(),
          undefined,
        ).success,
        false,
      );
      assert.equal(
        AutoMovieGeometrySolidMeshAuthorities.collect(
          mesh,
          [{ kind: "island", vertices: [0, 1, 2], chart: [[Number.NaN, 0], [1, 0], [0, 1]] }],
          new Map(),
          undefined,
        ).success,
        false,
      );
      assert.equal(
        AutoMovieGeometrySolidMeshAuthorities.collect(
          mesh,
          [{ kind: "start", vertices: ids, chart: [[0, 0], [0, 1], [0, 2], [0, 3]] }],
          new Map(),
          Number.NaN,
        ).success,
        false,
      );
      assert.equal(
        AutoMovieGeometrySolidMeshAuthorities.domainSegments(
          mesh,
          {
            ...faceInput,
            domainLoops: [
              {
                kind: "island",
                vertices: [ids[0]!, ids[2]!, ids[3]!],
                chart: [
                  [0, 0],
                  [4 * scale, 2 * scale],
                  [0, 2 * scale],
                ],
              },
            ],
          },
          new Map(),
          undefined,
        ).success,
        false,
      );
    }
  });
});
