import { AutoMovieGeometryMeshPath } from "./AutoMovieGeometryMeshPath";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieVector3Tuple } from "@automovie/interface";
import type { IAutoMovieMeshPath } from "../surface/IAutoMovieMeshPath";

test("AutoMovieGeometryMeshPath locates oriented section paths and computes independent polygon normals and centres", (): void => {
  function p(x: number, y: number, z: number): AutoMovieVector3Tuple {
    return [x, y, z];
  }
  const square: AutoMovieVector3Tuple[] = [
    p(0, 0, 0),
    p(2, 0, 0),
    p(2, 2, 0),
    p(0, 2, 0),
  ];
  const triangle: AutoMovieVector3Tuple[] = [
    p(0, 0, 0),
    p(3, 0, 0),
    p(0, 3, 0),
  ];
  assert.deepStrictEqual(
    AutoMovieGeometryMeshPath.newell(square),
    p(0, 0, 8),
    "square newell",
  );
  assert.deepStrictEqual(
    AutoMovieGeometryMeshPath.newell([...square].reverse()),
    p(0, 0, -8),
    "reversed newell",
  );
  assert.deepStrictEqual(
    AutoMovieGeometryMeshPath.newell(triangle),
    p(0, 0, 9),
    "triangle newell",
  );
  assert.deepStrictEqual(
    AutoMovieGeometryMeshPath.centroid(square),
    p(1, 1, 0),
    "square centroid",
  );
  assert.deepStrictEqual(
    AutoMovieGeometryMeshPath.centroid([...square].reverse()),
    p(1, 1, 0),
    "reversed centroid",
  );
  assert.deepStrictEqual(
    AutoMovieGeometryMeshPath.centroid(triangle),
    p(1, 1, 0),
    "triangle centroid",
  );
  assert.deepStrictEqual(
    AutoMovieGeometryMeshPath.centroid([p(0, 0, 0), p(1, 0, 0)]),
    null,
    "two points",
  );
  assert.deepStrictEqual(
    AutoMovieGeometryMeshPath.centroid([p(0, 0, 0), p(1, 0, 0), p(2, 0, 0)]),
    null,
    "collinear",
  );

  const positions: number[] = [];
  for (let c: number = 0; c < 8; c++)
    positions.push(
      (c & 1) * 10 - 5,
      ((c >> 1) & 1) * 10 - 5,
      ((c >> 2) & 1) * 10 - 5,
    );
  const indices: number[] = [
    0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4, 2, 6, 3, 3, 6, 7, 0,
    4, 2, 2, 4, 6, 1, 3, 5, 3, 7, 5,
  ];
  const axes: [number, number][] = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];
  const sections: IAutoMovieMeshPath.ISection[] = AutoMovieGeometryMeshPath.cut(
    { positions, indices },
    [{ station: 0, origin: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0] }],
    { directions: axes, persistence: 0.5 },
  );
  assert.deepStrictEqual(sections.length, 1, "sections");
  const section: IAutoMovieMeshPath.ISection = sections[0]!;
  assert.deepStrictEqual(section.pieces, 1, "pieces");
  assert.deepStrictEqual(section.loop?.length, 8, "loop points");
  assert.deepStrictEqual(section.area, 100, "area");
  assert.deepStrictEqual(section.centroid, p(0, 0, 0), "centroid");
  assert.deepStrictEqual(section.normal, p(0, 0, -1), "normal");
  assert.deepStrictEqual(section.reading?.extents, [5, 5, 5, 5], "extents");
  assert(nclose(section.reach!, 5 * Math.SQRT2, 1e-12), "reach");
  assert.deepStrictEqual(section.flags, [], "flags");
  assert.deepStrictEqual(section.checks, [], "checks");

  const missed: IAutoMovieMeshPath.ISection = AutoMovieGeometryMeshPath.cut(
    { positions, indices },
    [{ station: 20, origin: [0, 0, 20], u: [1, 0, 0], v: [0, 1, 0] }],
    { directions: axes, persistence: 0.5 },
  )[0]!;
  assert.equal(missed.loop, null);
  assert.equal(missed.reading, null);
  assert.equal(missed.normal, null);
  assert.equal(missed.centroid, null);
  assert.equal(missed.area, null);
  assert.equal(missed.reach, null);

  const tilted: IAutoMovieMeshPath.ISection[] = AutoMovieGeometryMeshPath.cut(
    { positions, indices },
    [
      { station: -2, origin: [-2, 0, 0], u: [0, 1, 0], v: [0, 0, 1] },
      { station: 0, origin: [0, 0, 0], u: [0, 1, 0], v: [0, 0, 1] },
      { station: 2, origin: [2, 0, 0], u: [0, 1, 0], v: [0, 0, 1] },
    ],
    { directions: axes, persistence: 0.5, jump: 0.1 },
  );
  assert.equal(tilted.length, 3);
  assert.ok(tilted.every((s): boolean => s.area === 100 && s.checks.length === 0));
});

test("AutoMovieGeometryMeshPath reads a loop along any number of support directions", (): void => {
  // A regular hexagon of inradius 1 has its flats square to these directions.
  const flats: [number, number][] = [0, 1, 2, 3, 4, 5].map(
    (i): [number, number] => [
      Math.cos((i * Math.PI) / 3),
      Math.sin((i * Math.PI) / 3),
    ],
  );
  const corners: [number, number][] = flats.map(
    (_, i): [number, number] => [
      (2 / Math.sqrt(3)) * Math.cos(((2 * i + 1) * Math.PI) / 6),
      (2 / Math.sqrt(3)) * Math.sin(((2 * i + 1) * Math.PI) / 6),
    ],
  );
  const hexagon: IAutoMovieMeshPath.IReading = AutoMovieGeometryMeshPath.read(
    corners,
    flats,
    0.01,
  );
  for (const extent of hexagon.extents)
    assert(nclose(extent, 1, 1e-12), "inradius");
  for (const { rho, reach } of hexagon.sectors) {
    // Neighbouring support lines meet in the hexagon's own corner.
    assert(nclose(rho!, 1, 1e-12), "corner reached");
    assert(nclose(reach!, 2 / Math.sqrt(3) - Math.sqrt(3) / 2, 1e-12), "reach");
  }

  // Three directions enclose the triangle whose flats face them.
  const three: IAutoMovieMeshPath.IReading = AutoMovieGeometryMeshPath.read(
    corners,
    [flats[0]!, flats[2]!, flats[4]!],
    0.01,
  );
  assert.strictEqual(three.sectors.length, 3, "sectors");
  for (const { reach } of three.sectors)
    assert(nclose(reach!, 1.5, 1e-12), "triangle corner");

  // Opposite directions have parallel support lines and no corner.
  assert.deepStrictEqual(
    AutoMovieGeometryMeshPath.read(corners, [flats[0]!, flats[3]!], 0.01)
      .sectors,
    [
      { rho: null, reach: null },
      { rho: null, reach: null },
    ],
    "no corner",
  );
});

test("AutoMovieGeometryMeshPath ascends hills and reads shoulders and sector pieces across scales", (): void => {
  for (const scale of [1e-2, 1, 1e2]) {
    // Octagonal loop around origin.
    const s: number = scale;
    const d: number = 0.75 * scale;
    const loop: [number, number][] = [
      [s, 0],
      [d, d],
      [0, s],
      [-d, d],
      [-s, 0],
      [-d, -d],
      [0, -s],
      [d, -d],
    ];
    // ascend() climbs to index 0 along [1, 0].
    assert.strictEqual(
      AutoMovieGeometryMeshPath.ascend(loop, [1, 0], 1, 0.01 * scale),
      0,
    );

    // pieces() over 4 cardinal directions.
    const dirs: [number, number][] = [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ];
    const pcs = AutoMovieGeometryMeshPath.pieces(loop, dirs, [0, 2, 4, 6]);
    assert.strictEqual(pcs.length, 4);
    assert.notStrictEqual(pcs[0]!.split, null);
    assert.notStrictEqual(pcs[0]!.angle, null);

    // Opposite directions -> no corner -> null split/angle/shoulders.
    const opp = AutoMovieGeometryMeshPath.pieces(loop, [[1, 0], [-1, 0]], [0, 4]);
    assert.strictEqual(opp[0]!.split, null);

    // shoulder() on a quarter arc and on degenerate < 2 points / parallel tangents.
    const [rho, reach] = AutoMovieGeometryMeshPath.shoulder(
      [[s, 0], [d, d], [0, s]],
      [0, 1],
      [-1, 0],
    );
    assert.notStrictEqual(rho, null);
    assert.notStrictEqual(reach, null);
    assert.deepStrictEqual(
      AutoMovieGeometryMeshPath.shoulder([[0, 0]], [1, 0], [0, 1]),
      [null, null],
    );
    assert.deepStrictEqual(
      AutoMovieGeometryMeshPath.shoulder([[0, 0], [s, 0]], [1, 0], [1, 0]),
      [null, null],
    );

    // Scale invariance of newell & centroid on rotated 3D plane (YZ plane).
    const yzSquare: [number, number, number][] = [
      [0, 0, 0],
      [0, 2 * s, 0],
      [0, 2 * s, 2 * s],
      [0, 0, 2 * s],
    ];
    const nw = AutoMovieGeometryMeshPath.newell(yzSquare);
    assert.ok(Math.abs(nw[0] - 8 * s * s) <= 1e-10 * s * s);
    const ct = AutoMovieGeometryMeshPath.centroid(yzSquare);
    assert.notStrictEqual(ct, null);
    assert.ok(Math.abs(ct![1] - s) <= 1e-11 * s);
    assert.ok(Math.abs(ct![2] - s) <= 1e-11 * s);
  }
});
