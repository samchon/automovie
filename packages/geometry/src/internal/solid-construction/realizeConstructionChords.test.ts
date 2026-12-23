import assert from "node:assert/strict";
import { throwsError } from "@automovie/config";
import { describe, test } from "vitest";
import type { IAutoMovieConstructionNode } from "@automovie/interface";

import { AutoMovieGeometryConstruction } from "../../geometry/construction/AutoMovieGeometryConstruction";
import { ConstructionShapes } from "../test/engine/construction/ConstructionShapes";
import type {
  IAutoMovieGeometryRealization,
} from "../../geometry/construction/IAutoMovieGeometryRealization";

/**
 * Build a two-face merged construction using curved `ConstructionShapes.part`
 * barrels so both faces trigger axial bisection and share a G2 blend seam.
 */
function buildJoinedBarrel(): IAutoMovieConstructionNode {
  const host: IAutoMovieConstructionNode = ConstructionShapes.part(
    "host",
    {
      origin: { x: -0.1, y: 0, z: 0 },
      u: { x: 0, y: 0, z: 1 },
      v: { x: 0, y: 1, z: 0 },
    },
    [0, 0.05, 0.1, 0.15, 0.2],
    (s: number): [number, number, number, number] => {
      const r: number = 0.03 + 0.01 * Math.sin((Math.PI * s) / 0.2);
      return [r, r, r, r];
    },
    "open",
  );
  const part: IAutoMovieConstructionNode = ConstructionShapes.part(
    "part",
    {
      origin: { x: 0, y: 0, z: 0 },
      u: { x: 0, y: 1, z: 0 },
      v: { x: 1, y: 0, z: 0 },
    },
    [0, 0.02, 0.04, 0.06, 0.08],
    (s: number): [number, number, number, number] => {
      const r: number = 0.015 + 0.005 * Math.sin((Math.PI * s) / 0.08);
      return [r, r, r, r];
    },
    "open",
  );
  return ConstructionShapes.join(
    "merge",
    "blend.part",
    host,
    part,
    {
      partFace: "part",
      hostFace: "host",
      part: { station: 0.04, phase: Math.PI / 2 },
      host: { station: 0.115, phase: 0.01 },
    },
    {
      part: { type: "chord", value: 0.004 },
      host: { type: "chord", value: 0.004 },
    },
  );
}

/** Count open (unpaired) undirected boundary edges in a triangle mesh. */
function openEdgeCount(indices: readonly number[]): number {
  const counts: Map<number, number> = new Map();
  for (let t: number = 0; t < indices.length; t += 3) {
    for (let k: number = 0; k < 3; ++k) {
      const a: number = indices[t + k]!;
      const b: number = indices[t + ((k + 1) % 3)]!;
      const lo: number = a < b ? a : b;
      const hi: number = a < b ? b : a;
      const key: number = lo * 1_000_000 + hi;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  let open: number = 0;
  for (const n of counts.values()) if (n === 1) ++open;
  return open;
}

describe("realizeConstruction per-face chords and display grid", (): void => {
  test("keeps unaffected host vertices bit-identical while relaxing only the overridden part face", (): void => {
    const root: IAutoMovieConstructionNode = buildJoinedBarrel();
    const uniform: IAutoMovieGeometryRealization.IRealization =
      AutoMovieGeometryConstruction.realize(
        { name: "uniform", root },
        { chord: 0.0002 },
      );
    const mixed: IAutoMovieGeometryRealization.IRealization =
      AutoMovieGeometryConstruction.realize(
        { name: "mixed", root },
        { chord: 0.0002, chords: new Map([["part", 0.004]]) },
      );
    assert.deepEqual(uniform.diagnostics, []);
    assert.deepEqual(mixed.diagnostics, []);

    const hostOwnerU: number = uniform.mesh.owners.indexOf("host");
    const hostOwnerM: number = mixed.mesh.owners.indexOf("host");
    const partOwnerU: number = uniform.mesh.owners.indexOf("part");
    const partOwnerM: number = mixed.mesh.owners.indexOf("part");
    assert.ok(hostOwnerU >= 0 && hostOwnerM >= 0);
    assert.ok(partOwnerU >= 0 && partOwnerM >= 0);

    const hostStationsU: number[] = [];
    const hostStationsM: number[] = [];
    let partCountU: number = 0;
    let partCountM: number = 0;
    const vertsU: number = uniform.mesh.positions.length / 3;
    const vertsM: number = mixed.mesh.positions.length / 3;
    for (let v: number = 0; v < vertsU; ++v) {
      const o: number = uniform.mesh.coordinates[3 * v]!;
      if (o === hostOwnerU) hostStationsU.push(uniform.mesh.coordinates[3 * v + 1]!);
      if (o === partOwnerU) ++partCountU;
    }
    for (let v: number = 0; v < vertsM; ++v) {
      const o: number = mixed.mesh.coordinates[3 * v]!;
      if (o === hostOwnerM) hostStationsM.push(mixed.mesh.coordinates[3 * v + 1]!);
      if (o === partOwnerM) ++partCountM;
    }
    assert.deepEqual(hostStationsM, hostStationsU);
    assert.ok(
      partCountM < partCountU,
      `expected relaxed part face to emit fewer vertices (${partCountM} < ${partCountU})`,
    );
  });

  test("ignores unknown face names in chords without changing geometry or diagnostics", (): void => {
    const root: IAutoMovieConstructionNode = buildJoinedBarrel();
    const base: IAutoMovieGeometryRealization.IRealization =
      AutoMovieGeometryConstruction.realize(
        { name: "base", root },
        { chord: 0.001 },
      );
    const extra: IAutoMovieGeometryRealization.IRealization =
      AutoMovieGeometryConstruction.realize(
        { name: "base", root },
        { chord: 0.001, chords: new Map([["nonexistent.face", 0.005]]) },
      );
    assert.deepEqual(extra.diagnostics, base.diagnostics);
    assert.deepEqual(extra.mesh.positions, base.mesh.positions);
    assert.deepEqual(extra.mesh.indices, base.mesh.indices);
    assert.deepEqual(extra.mesh.coordinates, base.mesh.coordinates);
  });

  test("decouples display grid density from analytic surfaces while keeping closed shells watertight and deterministic", (): void => {
    const closed: IAutoMovieConstructionNode = ConstructionShapes.ellipsoid(
      "shell",
      ConstructionShapes.DOWN,
      0.04,
      0.035,
      0.08,
      25,
    );
    const dense: IAutoMovieGeometryRealization.IRealization =
      AutoMovieGeometryConstruction.realize(
        { name: "dense", root: closed },
        { chord: 0.0002 },
      );
    const grid: Map<string, IAutoMovieGeometryRealization.IFaceGrid> =
      new Map([
        [
          "shell",
          {
            stationChord: 0.003,
            maxStationStep: 0.025,
            phases: 24,
          },
        ],
      ]);
    const lodA: IAutoMovieGeometryRealization.IRealization =
      AutoMovieGeometryConstruction.realize(
        { name: "lod", root: closed },
        { chord: 0.0002, grid },
      );
    const lodB: IAutoMovieGeometryRealization.IRealization =
      AutoMovieGeometryConstruction.realize(
        { name: "lod", root: closed },
        { chord: 0.0002, grid },
      );

    assert.deepEqual(lodA.diagnostics, []);
    assert.equal(openEdgeCount(lodA.mesh.indices), 0);
    assert.ok(
      lodA.mesh.positions.length < dense.mesh.positions.length,
      `expected display-grid LOD to reduce vertex count (${lodA.mesh.positions.length / 3} < ${dense.mesh.positions.length / 3})`,
    );
    assert.deepEqual(lodA.mesh.positions, lodB.mesh.positions);
    assert.deepEqual(lodA.mesh.indices, lodB.mesh.indices);
    assert.deepEqual(lodA.mesh.coordinates, lodB.mesh.coordinates);
    assert.deepEqual(lodA.mesh.owners, dense.mesh.owners);
  });

  test("preserves joined seam continuity when display grid thins both faces around a blend", (): void => {
    const root: IAutoMovieConstructionNode = buildJoinedBarrel();
    const grid: Map<string, IAutoMovieGeometryRealization.IFaceGrid> =
      new Map([
        [
          "host",
          {
            stationChord: 0.003,
            maxStationStep: 0.04,
            phases: 24,
          },
        ],
        [
          "part",
          {
            stationChord: 0.003,
            maxStationStep: 0.03,
            phases: 16,
          },
        ],
      ]);
    const dense: IAutoMovieGeometryRealization.IRealization =
      AutoMovieGeometryConstruction.realize(
        { name: "dense-join", root },
        { chord: 0.0002 },
      );
    const lod: IAutoMovieGeometryRealization.IRealization =
      AutoMovieGeometryConstruction.realize(
        { name: "lod-join", root },
        { chord: 0.0002, grid },
      );
    assert.deepEqual(lod.diagnostics, []);
    assert.deepEqual(lod.mesh.owners, dense.mesh.owners);
    assert.ok(lod.mesh.positions.length < dense.mesh.positions.length);
    // Open edges must appear only at the 3 open tube ends (2 host ends + 1 part end = 24 + 24 + 16 = 64), zero interior seam cracks.
    assert.equal(openEdgeCount(lod.mesh.indices), 24 + 24 + 16);
  });

  test("refuses nonpositive chords and invalid display-grid parameters before work begins", (): void => {
    const cyl: IAutoMovieConstructionNode = ConstructionShapes.cylinder(
      "cyl",
      {
        origin: { x: 0, y: 0, z: 0 },
        u: { x: 1, y: 0, z: 0 },
        v: { x: 0, y: 0, z: 1 },
      },
      0.02,
      0.1,
    );
    throwsError(
      (): void => {
        AutoMovieGeometryConstruction.realize(
          { name: "bad-chord", root: cyl },
          { chord: 0.001, chords: new Map([["cyl", 0]]) },
        );
      },
      "is not positive",
    );
    throwsError(
      (): void => {
        AutoMovieGeometryConstruction.realize(
          { name: "bad-phases", root: cyl },
          { chord: 0.001, grid: new Map([["cyl", { phases: 10 }]]) },
        );
      },
      "multiple of 4 between 12 and 16384",
    );
    throwsError(
      (): void => {
        AutoMovieGeometryConstruction.realize(
          { name: "huge-phases", root: cyl },
          {
            chord: 0.001,
            grid: new Map([["cyl", { phases: 4 * 1073741824 }]]),
          },
        );
      },
      "multiple of 4 between 12 and 16384",
    );
    throwsError(
      (): void => {
        AutoMovieGeometryConstruction.realize(
          { name: "bad-window", root: cyl },
          {
            chord: 0.001,
            grid: new Map([
              [
                "cyl",
                { windows: [{ start: 0.08, end: 0.04, stationChord: 0.001 }] },
              ],
            ]),
          },
        );
      },
      "requires end > start",
    );
  });
});
