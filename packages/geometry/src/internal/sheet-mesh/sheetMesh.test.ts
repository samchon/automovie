import type {
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometrySheetMeshOperations,
} from "../../index";

const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

describe("AutoMovieGeometrySheetMeshOperations", (): void => {
  test("thinnestFace and sheetForm recover thickness, area, and reject round or normal-aligned solids", (): void => {
    const slab: IAutoMovieRigSolid = {
      kind: "box",
      id: "panel",
      material: "fabric",
      transform: STILL,
      halfExtents: { x: 0.5, y: 0.002, z: 0.25 },
    };
    const thin = AutoMovieGeometrySheetMeshOperations.thinnestFace(slab);
    assert.ok(thin !== null);
    assert.ok(Math.abs(thin.thickness - 0.004) < 1e-12);
    assert.ok(Math.abs(Math.abs(thin.normal.y) - 1) < 1e-12);

    const form = AutoMovieGeometrySheetMeshOperations.sheetForm(slab, { x: 1, y: 0, z: 0 });
    assert.ok(form !== null);
    assert.ok(Math.abs(form.area - 0.5) < 1e-12);
    assert.equal(AutoMovieGeometrySheetMeshOperations.sheetForm(slab, { x: 0, y: 1, z: 0 }), null);

    const sphere: IAutoMovieRigSolid = {
      kind: "sphere",
      id: "ball",
      material: "rubber",
      transform: STILL,
      radius: 0.1,
    };
    assert.equal(AutoMovieGeometrySheetMeshOperations.thinnestFace(sphere), null);
  });

  test("sheetMesh and layFlatSheet triangulate within cell length and preserve area", (): void => {
    const slab: IAutoMovieRigSolid = {
      kind: "box",
      id: "cloth",
      material: "fabric",
      transform: STILL,
      halfExtents: { x: 0.4, y: 0.001, z: 0.3 },
    };
    const form = AutoMovieGeometrySheetMeshOperations.sheetForm(slab, { x: 1, y: 0, z: 0 })!;
    const surface = AutoMovieGeometrySheetMeshOperations.layFlatSheet(form, 0.25);
    assert.equal(surface.pieces.length, 1);
    const area: number = AutoMovieGeometrySheetMeshOperations.measureSheetArea(
      surface.points,
      surface.pieces[0]!.triangles,
    );
    assert.ok(Math.abs(area - 0.48) < 1e-12);

    const carry = AutoMovieGeometrySheetMeshOperations.carryingPoints(
      surface.points,
      surface.pieces[0]!.triangles,
      { x: 0, y: 0.05, z: 0 },
    );
    const weightSum: number = carry.reduce(
      (sum: number, item): number => sum + item.weight,
      0,
    );
    assert.ok(Math.abs(weightSum - 1) < 1e-12);

    const held = AutoMovieGeometrySheetMeshOperations.heldPoints(surface, [
      { x: -0.4, y: 0, z: -0.3 },
      { x: 0.4, y: 0, z: -0.3 },
    ]);
    assert.ok(held.length >= 2);
  });

  test("joinSheets stitches perpendicular wall panels into a single oriented manifold and rejects disconnected ones", (): void => {
    const wallA: IAutoMovieRigSolid = {
      kind: "box",
      id: "a",
      material: "fabric",
      transform: { position: { x: 0, y: 0.25, z: 0 }, rotation: STILL.rotation },
      halfExtents: { x: 0.25, y: 0.25, z: 0.002 },
    };
    const wallB: IAutoMovieRigSolid = {
      kind: "box",
      id: "b",
      material: "fabric",
      transform: { position: { x: 0.25, y: 0.25, z: 0.25 }, rotation: STILL.rotation },
      halfExtents: { x: 0.002, y: 0.25, z: 0.25 },
    };
    const formA = AutoMovieGeometrySheetMeshOperations.sheetForm(wallA, { x: 0, y: 1, z: 0 })!;
    const formB = AutoMovieGeometrySheetMeshOperations.sheetForm(wallB, { x: 0, y: 1, z: 0 })!;
    const joined = AutoMovieGeometrySheetMeshOperations.joinSheets([formA, formB], 0.3);
    assert.ok(joined !== null);
    assert.equal(joined.pieces.length, 2);
    const totalArea: number = joined.pieces.reduce(
      (sum: number, piece): number =>
        sum + AutoMovieGeometrySheetMeshOperations.measureSheetArea(joined.points, piece.triangles),
      0,
    );
    assert.ok(Math.abs(totalArea - 0.5) < 1e-9);

    const farWall: IAutoMovieRigSolid = {
      kind: "box",
      id: "far",
      material: "fabric",
      transform: { position: { x: 5, y: 0.25, z: 5 }, rotation: STILL.rotation },
      halfExtents: { x: 0.25, y: 0.25, z: 0.002 },
    };
    const formFar = AutoMovieGeometrySheetMeshOperations.sheetForm(farWall, { x: 0, y: 1, z: 0 })!;
    assert.equal(AutoMovieGeometrySheetMeshOperations.joinSheets([formA, formFar], 0.3), null);
  });

  test("layPieces folds two sewn panels over their shared seam with zero open gap", (): void => {
    const laid = AutoMovieGeometrySheetMeshOperations.layPieces(
      {
        flat: [
          { x: 0, y: 0 },
          { x: 1, y: 0 },
          { x: 1, y: 1 },
          { x: 0, y: 1 },
          { x: 0, y: 0 },
          { x: 1, y: 0 },
          { x: 1, y: 1 },
          { x: 0, y: 1 },
        ],
        panels: ["front", "front", "front", "front", "back", "back", "back", "back"],
        particles: [0, 1, 2, 3, 1, 0, 3, 2],
      },
      0.01,
    );
    assert.equal(laid.positions.length, 24);
    assert.ok(laid.gap.distance < 1e-12);
  });

  test("flatOf keeps the origin and drops the height above a turned plane", (): void => {
    const point: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    assert.deepEqual(
      AutoMovieGeometrySheetMeshOperations.flatOf({ along: { x: 1, y: 0, z: 0 }, across: { x: 0, y: 0, z: 1 } }, point),
      point,
    );
    // The first thread runs up, the second along x, and z is the height above the plane.
    assert.deepEqual(
      AutoMovieGeometrySheetMeshOperations.flatOf({ along: { x: 0, y: 1, z: 0 }, across: { x: 1, y: 0, z: 0 } }, { x: 2, y: 3, z: 5 }),
      { x: 3, y: 0, z: 2 },
    );
  });

  test("sheetMesh collapses triangular apex to a single vertex without degenerate triangles", (): void => {
    const triangleMesh = AutoMovieGeometrySheetMeshOperations.sheetMesh(
      {
        outline: [
          { x: 0, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 },
          { x: 0.5, y: 0, z: 1 },
        ],
      },
      0.5,
    );
    assert.ok(triangleMesh.triangles.length >= 3);
    for (let i: number = 0; i < triangleMesh.triangles.length; i += 3) {
      const a: number = triangleMesh.triangles[i]!;
      const b: number = triangleMesh.triangles[i + 1]!;
      const c: number = triangleMesh.triangles[i + 2]!;
      assert.ok(a !== b && b !== c && c !== a);
    }
    assert.ok(
      Math.abs(AutoMovieGeometrySheetMeshOperations.measureSheetArea(triangleMesh.points, triangleMesh.triangles) - 0.5) < 1e-12,
    );
  });

  test("laySheetSurface handles empty, single, and joined forms, and joinSheets rejects non-manifold T-junctions", (): void => {
    assert.equal(AutoMovieGeometrySheetMeshOperations.laySheetSurface([], 0.2), null);
    const panel = (x: number, z: number, hx: number, hz: number): IAutoMovieRigSolid => ({
      kind: "box",
      id: `p_${x}_${z}`,
      material: "fabric",
      transform: { position: { x, y: 0.25, z }, rotation: STILL.rotation },
      halfExtents: { x: hx, y: 0.25, z: hz },
    });
    const f1 = AutoMovieGeometrySheetMeshOperations.sheetForm(panel(0.25, 0, 0.25, 0.002), { x: 0, y: 1, z: 0 })!;
    const f2 = AutoMovieGeometrySheetMeshOperations.sheetForm(panel(-0.25, 0, 0.25, 0.002), { x: 0, y: 1, z: 0 })!;
    const f3 = AutoMovieGeometrySheetMeshOperations.sheetForm(panel(0, 0.25, 0.002, 0.25), { x: 0, y: 1, z: 0 })!;
    assert.equal(AutoMovieGeometrySheetMeshOperations.laySheetSurface([f1], 0.3)?.pieces.length, 1);
    assert.equal(AutoMovieGeometrySheetMeshOperations.laySheetSurface([f1, f3], 0.3)?.pieces.length, 2);
    // Three panels meeting along the same vertical spine (0, y, 0) make a non-manifold edge (>2 triangles).
    assert.equal(AutoMovieGeometrySheetMeshOperations.joinSheets([f1, f2, f3], 0.3), null);
  });

  test("metPoints and heldPoints handle planar intersections, multi-piece slab clipping, and disjoint fallback", (): void => {
    const pts: readonly IAutoMovieVector3[] = [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 0, z: 1 },
    ];
    const tris: Uint32Array = Uint32Array.of(0, 1, 2);
    assert.deepEqual([...AutoMovieGeometrySheetMeshOperations.metPoints(pts, tris, [{ x: 0.2, y: 0, z: 0.2 }])].sort(), [0, 1, 2]);
    assert.equal(AutoMovieGeometrySheetMeshOperations.metPoints(pts, tris, [{ x: 5, y: 0, z: 5 }]).size, 0);

    // Two perpendicular walls joined at x = 0.25: a holding strip on wall A (z = 0) stays
    // inside wall A's thickness slab and avoids grabbing the far end of wall B (z = 0.5).
    const wallA = AutoMovieGeometrySheetMeshOperations.sheetForm(
      {
        kind: "box",
        id: "wa",
        material: "fabric",
        transform: { position: { x: 0, y: 0.25, z: 0 }, rotation: STILL.rotation },
        halfExtents: { x: 0.25, y: 0.25, z: 0.002 },
      },
      { x: 0, y: 1, z: 0 },
    )!;
    const wallB = AutoMovieGeometrySheetMeshOperations.sheetForm(
      {
        kind: "box",
        id: "wb",
        material: "fabric",
        transform: { position: { x: 0.25, y: 0.25, z: 0.25 }, rotation: STILL.rotation },
        halfExtents: { x: 0.002, y: 0.25, z: 0.25 },
      },
      { x: 0, y: 1, z: 0 },
    )!;
    const joined = AutoMovieGeometrySheetMeshOperations.joinSheets([wallA, wallB], 0.3)!;
    const nearWallA = AutoMovieGeometrySheetMeshOperations.heldPoints(joined, [
      { x: -0.2, y: 0.25, z: 0 },
      { x: 0.0, y: 0.25, z: 0 },
    ]);
    assert.ok(nearWallA.length > 0);
    assert.ok(nearWallA.every((idx: number): boolean => joined.points[idx]!.z <= 0.01));

    // Disjoint shape beside the sheet falls back to the nearest vertex to each corner.
    const fallback = AutoMovieGeometrySheetMeshOperations.heldPoints(joined, [{ x: -10, y: 0.25, z: 0 }]);
    assert.equal(fallback.length, 1);
  });

  test("metPoints takes coordinates as exact unless a rounding is given, and measures it as a distance", (): void => {
    const points: readonly IAutoMovieVector3[] = [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 0, z: 1 },
    ];
    const met = (shape: readonly IAutoMovieVector3[], rounding?: number): number =>
      AutoMovieGeometrySheetMeshOperations.metPoints(points, Uint32Array.of(0, 1, 2), shape, rounding).size;
    const below = (z: number): readonly IAutoMovieVector3[] => [{ x: 0.2, y: 0, z }, { x: 0.8, y: 0, z }];
    assert.equal(met(below(0)), 3);
    assert.equal(met(below(-1e-16)), 0);
    assert.equal(met(below(-1e-16), 1e-15), 3);
    assert.equal(met(below(-1e-14), 1e-15), 0);
    // The long side x + z = 1 has the length sqrt(2). A point moved by d along both axes from its
    // middle is sqrt(2) d away: 0.0099 m for d = 0.007 and 0.01018 m for d = 0.0072.
    assert.equal(met([{ x: 0.507, y: 0, z: 0.507 }], 0.01), 3);
    assert.equal(met([{ x: 0.5072, y: 0, z: 0.5072 }], 0.01), 0);
  });

  test("heldPoints holds the whole row of a hem on the outline within rounding, and two corners of a hem outside", (): void => {
    // 0.8 m by 0.6 m in cells of 0.25 m: four columns and three rows, so five points at each of
    // z = -0.3, -0.1, 0.1 and 0.3. The hem z = -0.3 touches the cells of the first row alone.
    const row: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    for (const scale of [1e-3, 1, 1e3]) {
      const surface = AutoMovieGeometrySheetMeshOperations.layFlatSheet(
        {
          origin: { x: 0, y: 0, z: 0 },
          along: { x: 1, y: 0, z: 0 },
          across: { x: 0, y: 0, z: 1 },
          thickness: 0.002 * scale,
          area: 0.48 * scale * scale,
          outline: [[-0.4, -0.3], [0.4, -0.3], [0.4, 0.3], [-0.4, 0.3]].map(
            ([x, z]): IAutoMovieVector3 => ({ x: x! * scale, y: 0, z: z! * scale }),
          ),
        },
        0.25 * scale,
      );
      assert.equal(surface.points.length, 20);
      /** Points held by a line whose two ends lie outside the hem by the given shares of the scale. */
      const held = (left: number, right: number, from: number = -0.4, to: number = 0.4): readonly number[] =>
        AutoMovieGeometrySheetMeshOperations.heldPoints(surface, [
          { x: from * scale, y: 0, z: (-0.3 - left) * scale },
          { x: to * scale, y: 0, z: (-0.3 - right) * scale },
        ]);
      for (const [left, right] of [[0, 0], [1e-16, 1e-16], [1e-15, 1e-15], [0, 1e-15], [1e-15, 0], [-1e-15, 1e-15], [-1e-9, -1e-9]])
        assert.deepEqual(held(left!, right!), row, `${left} and ${right} at ${scale}`);
      // Beyond the rounding of 32 epsilon of 0.4, which is 2.8e-15, the hem lies outside.
      for (const outside of [1e-14, 1e-12, 1e-9, 0.01])
        assert.deepEqual(held(outside, outside), [0, 4], `${outside} at ${scale}`);
      // A line that goes on from the hem beside the sheet touches nothing either.
      assert.deepEqual(held(0, 0, 0.5, 1), [4]);
    }
  });

  test("heldPoints holds the whole row of a hem on a sheet that is turned and moved", (): void => {
    const position: IAutoMovieVector3 = { x: 3, y: -2, z: 5 };
    for (const rotation of [
      { x: 0.6, y: 0, z: 0, w: 0.8 },
      { x: 0.5, y: 0.5, z: 0.5, w: 0.5 },
      { x: 0.48, y: 0.64, z: 0, w: 0.6 },
      { x: 0.48, y: 0.36, z: -0.64, w: 0.48 },
    ]) {
      const turned = (x: number, z: number): IAutoMovieVector3 =>
        AutoMovieGeometryQuaternion.rotateVector(rotation, { x, y: 0, z });
      const placed = (x: number, z: number): IAutoMovieVector3 => {
        const arm: IAutoMovieVector3 = turned(x, z);
        return { x: position.x + arm.x, y: position.y + arm.y, z: position.z + arm.z };
      };
      const surface = AutoMovieGeometrySheetMeshOperations.layFlatSheet(
        AutoMovieGeometrySheetMeshOperations.sheetForm(
          {
            kind: "box",
            id: "cloth",
            material: "fabric",
            transform: { position, rotation },
            halfExtents: { x: 0.4, y: 0.001, z: 0.3 },
          },
          turned(1, 0),
        )!,
        0.25,
      );
      const inward: IAutoMovieVector3 = turned(0, 1);
      /** Coordinate of a point across the hem, which lies at -0.3; the first two rows lie below -0.05. */
      const heightOf = ({ x, y, z }: IAutoMovieVector3): number =>
        (x - position.x) * inward.x + (y - position.y) * inward.y + (z - position.z) * inward.z;
      const row: readonly number[] = [...surface.points.keys()].filter(
        (index: number): boolean => heightOf(surface.points[index]!) < -0.05,
      );
      assert.equal(row.length, 10);
      assert.deepEqual(AutoMovieGeometrySheetMeshOperations.heldPoints(surface, [placed(-0.4, -0.3), placed(0.4, -0.3)]), row);
      assert.deepEqual(AutoMovieGeometrySheetMeshOperations.heldPoints(surface, [placed(-0.4, -0.3 + 1e-9), placed(0.4, -0.3 + 1e-9)]), row);
      const outside = AutoMovieGeometrySheetMeshOperations.heldPoints(surface, [placed(-0.4, -0.3 - 1e-9), placed(0.4, -0.3 - 1e-9)]);
      assert.equal(outside.length, 2);
      assert.ok(outside.every((index: number): boolean => Math.abs(heightOf(surface.points[index]!) + 0.3) < 1e-9));
    }
  });

  test("heldPoints holds the whole hem of joined walls within rounding, and two corners of a hem below them", (): void => {
    const wall = (id: string, x: number, z: number, hx: number, hz: number) =>
      AutoMovieGeometrySheetMeshOperations.sheetForm(
        {
          kind: "box",
          id,
          material: "fabric",
          transform: { position: { x, y: 0.25, z }, rotation: STILL.rotation },
          halfExtents: { x: hx, y: 0.25, z: hz },
        },
        { x: 0, y: 1, z: 0 },
      )!;
    const joined = AutoMovieGeometrySheetMeshOperations.joinSheets([wall("a", 0, 0, 0.25, 0.002), wall("b", 0.25, 0.25, 0.002, 0.25)], 0.3)!;
    const held = (y: number): readonly number[] =>
      AutoMovieGeometrySheetMeshOperations.heldPoints(joined, [{ x: -0.25, y, z: 0 }, { x: 0.25, y, z: 0 }]);
    // The lower side of the first wall is 0.5 m long, so its middle is a point of the mesh too.
    const hem: readonly number[] = [...joined.points.keys()].filter((index: number): boolean => {
      const { y, z } = joined.points[index]!;
      return Math.abs(y) < 1e-12 && Math.abs(z) < 1e-12;
    });
    assert.equal(hem.length, 3);
    assert.ok(hem.every((index: number): boolean => held(0).includes(index)));
    assert.deepEqual(held(-1e-16), held(0));
    assert.deepEqual(held(-1e-15), held(0));
    const below = held(-1e-9);
    assert.equal(below.length, 2);
    assert.ok(below.every((index: number): boolean =>
      hem.includes(index) && Math.abs(Math.abs(joined.points[index]!.x) - 0.25) < 1e-9));
  });

  test("layPieces handles overlays, disconnected pieces, and non-zero open seam gaps", (): void => {
    // Patch overlay sewn onto outer face of front, plus a disconnected pocket placed beside it.
    const withOverlay = AutoMovieGeometrySheetMeshOperations.layPieces(
      {
        flat: [
          { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 },
          { x: 0, y: 0 }, { x: 0.4, y: 0 }, { x: 0.4, y: 0.4 },
          { x: 0, y: 0 }, { x: 0.2, y: 0 }, { x: 0.2, y: 0.2 },
        ],
        panels: ["front", "front", "front", "front", "patch", "patch", "patch", "loose", "loose", "loose"],
        particles: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
        overlays: [{ id: "patch", above: [4, 5], below: [0, 1], side: "outer" }],
      },
      0.02,
    );
    // Patch lies at +apart/2 above front (level 0), and loose lies to the right of x = 1.
    assert.ok(Math.abs(withOverlay.positions[3 * 4 + 1]! - 0.01) < 1e-12);
    assert.ok(withOverlay.positions[3 * 7]! >= 1.02 - 1e-12);

    // One piece stitched to itself across opposite edges (a tube): the seam stays open in the
    // flat layout with gap.distance equal to the panel width (1.0 m).
    const tube = AutoMovieGeometrySheetMeshOperations.layPieces(
      {
        flat: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }],
        panels: ["sleeve", "sleeve", "sleeve", "sleeve"],
        particles: [0, 0, 1, 1],
      },
      0.01,
    );
    assert.ok(Math.abs(tube.gap.distance - 1) < 1e-12);
    assert.equal(tube.gap.piece, "sleeve");
  });

  test("joinSheets refines only active long triangles across generations while preserving exact seam order (#8093)", (): void => {
    const makePanel = (x0: number, x1: number, z0: number, z1: number) => ({
      origin: { x: 0, y: 0, z: 0 },
      along: { x: 1, y: 0, z: 0 },
      across: { x: 0, y: 0, z: 1 },
      thickness: 1e-4,
      area: (x1 - x0) * (z1 - z0),
      outline: [
        { x: x0, y: 0, z: z0 },
        { x: x1, y: 0, z: z0 },
        { x: x1, y: 0, z: z1 },
        { x: x0, y: 0, z: z1 },
      ],
    });
    // Chain of N=8 / 2N=16 already-short remote square tiles (0.1 m <= cell 0.2 m) joined to one long 1.6 m patch.
    for (const n of [8, 16]) {
      const forms = [
        ...Array.from({ length: n }, (_, i) => makePanel(i * 0.1, (i + 1) * 0.1, 0, 0.1)),
        makePanel(n * 0.1, n * 0.1 + 1.6, 0, 0.1),
      ];
      const joined = AutoMovieGeometrySheetMeshOperations.joinSheets(forms, 0.2);
      assert.ok(joined !== null);
      assert.equal(joined.pieces.length, n + 1);
      // Every remote tile keeps its exact 4 fan triangles without redundant subdivision.
      for (let i: number = 0; i < n; ++i) {
        assert.equal(joined.pieces[i]!.triangles.length, 12);
      }
      // Every emitted edge satisfies length <= cell (0.2 m + 1e-12) and total area matches exactly.
      let totalArea: number = 0;
      for (const piece of joined.pieces) {
        totalArea += AutoMovieGeometrySheetMeshOperations.measureSheetArea(joined.points, piece.triangles);
        const tris = piece.triangles;
        for (let t: number = 0; t < tris.length; t += 3) {
          const a = joined.points[tris[t]!]!;
          const b = joined.points[tris[t + 1]!]!;
          const c = joined.points[tris[t + 2]!]!;
          for (const [u, v] of [[a, b], [b, c], [c, a]] as const) {
            const len = Math.hypot(u.x - v.x, u.y - v.y, u.z - v.z);
            assert.ok(len <= 0.2 + 1e-12, `edge length ${len} exceeded cell 0.2`);
          }
        }
      }
      assert.ok(Math.abs(totalArea - (n * 0.01 + 0.16)) < 1e-9);
    }
    // Non-manifold T-junction of three panels sharing one edge is still rejected as null.
    const tA = makePanel(0, 0.2, 0, 0.2);
    const tB = makePanel(0.2, 0.4, 0, 0.2);
    const tC = {
      origin: { x: 0.2, y: 0, z: 0 },
      along: { x: 0, y: 1, z: 0 },
      across: { x: 0, y: 0, z: 1 },
      thickness: 1e-4,
      area: 0.04,
      outline: [
        { x: 0, y: 0, z: 0 },
        { x: 0.2, y: 0, z: 0 },
        { x: 0.2, y: 0, z: 0.2 },
        { x: 0, y: 0, z: 0.2 },
      ],
    };
    assert.equal(AutoMovieGeometrySheetMeshOperations.joinSheets([tA, tB, tC], 0.5), null);
  });

  test("bounds sheet edges at an exact cube-root spacing, reconstructs carried points and reads flatOf at two points", (): void => {
    // A cube of volume 0.125 m^3 has exact binary64 cube root 0.5 m.
    const volume: number = 0.125;
    const cell: number = 0.5;
    assert.equal(cell * cell * cell, volume);
    const square: readonly IAutoMovieVector3[] = [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 1, y: 0, z: 1 },
      { x: 0, y: 0, z: 1 },
    ];
    const mesh = AutoMovieGeometrySheetMeshOperations.sheetMesh({ outline: square }, cell);
    assert.equal(mesh.points.length, 9);
    assert.equal(mesh.triangles.length, 8 * 3);
    let area: number = 0;
    for (let i = 0; i < mesh.triangles.length; i += 3) {
      const a = mesh.points[mesh.triangles[i]!]!;
      const b = mesh.points[mesh.triangles[i + 1]!]!;
      const c = mesh.points[mesh.triangles[i + 2]!]!;
      for (const point of [a, b, c]) {
        assert.equal(point.y, 0, "sheet lies in its plane");
        assert.ok(point.x >= 0 && point.x <= 1 && point.z >= 0 && point.z <= 1);
      }
      for (const [p, q] of [[a, b], [b, c], [c, a]] as const) {
        const dx = Math.abs(p.x - q.x);
        const dz = Math.abs(p.z - q.z);
        const length = Math.hypot(dx, dz);
        // Ordinary grid sides are bounded by cell; diagonal chords by cell * sqrt(2).
        if (dx === 0 || dz === 0) assert.ok(length <= cell * (1 + 1e-12), `ordinary side ${length}`);
        else assert.ok(length <= cell * Math.SQRT2 * (1 + 1e-12), `diagonal ${length}`);
      }
      const cross = (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
      assert.ok(cross > 0, `oriented face ${cross}`);
      area += cross / 2;
    }
    assert.ok(Math.abs(area - 1) <= 1e-12, `area ${area}`);
    const place: IAutoMovieVector3 = { x: 0.3, y: 0, z: 0.4 };
    const carried = AutoMovieGeometrySheetMeshOperations.carryingPoints(mesh.points, mesh.triangles, place);
    assert.ok(carried.length === 3);
    let sum: number = 0;
    let rx: number = 0;
    let rz: number = 0;
    for (const { index, weight } of carried) {
      sum += weight;
      rx += weight * mesh.points[index]!.x;
      rz += weight * mesh.points[index]!.z;
    }
    assert.ok(Math.abs(sum - 1) <= 1e-12);
    assert.ok(Math.abs(rx - place.x) <= 1e-12 && Math.abs(rz - place.z) <= 1e-12);
    // Control: forcing a wrong nonzero weight on a different non-origin vertex moves the reconstruction.
    const wrongIndex: number = carried.findIndex((entry) =>
      mesh.points[entry.index]!.x !== 0 || mesh.points[entry.index]!.z !== 0);
    assert.ok(wrongIndex >= 0);
    const wrong = carried.map((entry, i) => ({ ...entry, weight: i === wrongIndex ? entry.weight + 0.25 : entry.weight }));
    let wx: number = 0;
    let wz: number = 0;
    for (const { index, weight } of wrong) {
      wx += weight * mesh.points[index]!.x;
      wz += weight * mesh.points[index]!.z;
    }
    assert.ok(Math.hypot(wx - place.x, wz - place.z) > 1e-3);
    // flatOf projects two independent nonzero points onto the declared frame.
    const frame = { along: { x: 1, y: 0, z: 0 }, across: { x: 0, y: 0, z: 1 } };
    assert.deepEqual(
      AutoMovieGeometrySheetMeshOperations.flatOf(frame, { x: 2, y: 3, z: 5 }),
      { x: 2, y: 0, z: 5 },
    );
    assert.deepEqual(
      AutoMovieGeometrySheetMeshOperations.flatOf(frame, { x: -4, y: 7, z: 1 }),
      { x: -4, y: 0, z: 1 },
    );
    // Fallback vertex identity: a shape touching no triangle holds the nearest mesh vertex.
    const surface = AutoMovieGeometrySheetMeshOperations.layFlatSheet(
      { origin: { x: 0, y: 0, z: 0 }, along: { x: 1, y: 0, z: 0 }, across: { x: 0, y: 0, z: 1 }, thickness: 0.001, area: 1, outline: square },
      cell,
    );
    const fallback = AutoMovieGeometrySheetMeshOperations.heldPoints(surface, [{ x: 10, y: 0, z: 10 }]);
    assert.deepEqual(fallback, [8]);
    assert.deepEqual(
      [surface.points[fallback[0]!]!.x, surface.points[fallback[0]!]!.y, surface.points[fallback[0]!]!.z],
      [1, 0, 1],
    );
  });

  test("preserves the 0.125 m grid with 81 points and 128 oriented triangles", (): void => {
    const cell: number = 0.125;
    const square: readonly IAutoMovieVector3[] = [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 1, y: 0, z: 1 },
      { x: 0, y: 0, z: 1 },
    ];
    const mesh = AutoMovieGeometrySheetMeshOperations.sheetMesh({ outline: square }, cell);
    assert.equal(mesh.points.length, 81);
    assert.equal(mesh.triangles.length, 128 * 3);
    let area: number = 0;
    for (let i = 0; i < mesh.triangles.length; i += 3) {
      const a = mesh.points[mesh.triangles[i]!]!;
      const b = mesh.points[mesh.triangles[i + 1]!]!;
      const c = mesh.points[mesh.triangles[i + 2]!]!;
      for (const [p, q] of [[a, b], [b, c], [c, a]] as const) {
        const length = Math.hypot(p.x - q.x, p.z - q.z);
        assert.ok(length <= cell * Math.SQRT2 * (1 + 1e-12), `edge ${length}`);
      }
      const cross = (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
      assert.ok(cross > 0, `oriented face ${cross}`);
      area += cross / 2;
    }
    assert.ok(Math.abs(area - 1) <= 1e-12, `area ${area}`);
  });
});
