import { rigSurfaceNetwork } from "./rigSurfaceNetwork";
import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieSurfaceNetwork,
  IAutoMovieSurfaceNetworkSweepEdge,
  IAutoMovieSweep,
  IAutoMovieSweepSectionSketch,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { sweepBottle } from "../test/engine/sweepBottle";
import { sweepBranchedBody } from "../test/engine/sweepBranchedBody";
import { sweepManifold } from "../test/engine/sweepManifold";
import { sweepTransitionTube } from "../test/engine/sweepTransitionTube";
import { evaluateSubdivisionStencilTable } from "../subdivision-limit/evaluateSubdivisionStencilTable";
import { subdivideSurface } from "../subdivision-refinement/subdivideSurface";

function fixed(n: number): IAutoMovieSurfaceNetwork.ICounts {
  return { lowest: n, low: n, medium: n, high: n };
}

function assertArrayClose(
  actual: ArrayLike<number>,
  expected: ArrayLike<number>,
  tolerance: number,
  what: string,
): void {
  assert.equal(actual.length, expected.length, what);
  for (let i: number = 0; i < actual.length; ++i)
    assert.ok(
      nclose(actual[i]!, expected[i]!, tolerance),
      `${what}[${i}]: ${actual[i]} vs ${expected[i]}`,
    );
}

function assertArrayDiffers(
  actual: ArrayLike<number>,
  expected: ArrayLike<number>,
): void {
  assert.equal(actual.length, expected.length);
  let largest: number = 0;
  for (let i: number = 0; i < actual.length; ++i)
    largest = Math.max(largest, Math.abs(actual[i]! - expected[i]!));
  assert.ok(largest > 1e-9, `arrays differ by ${largest}`);
}

const COLUMNS: number = 16;
const ROWS: number = 4;

/**
 * A circle of 128 cubic arcs with handles of 4/3 tan(theta / 4), true to its
 * radius within 3e-13 of it.
 */
function circle(radius: number, sharpness: number = 0): IAutoMovieSweepSectionSketch {
  const count: number = 128;
  const turn: number = (2 * Math.PI) / count;
  const handle: number = (4 / 3) * Math.tan(turn / 4);
  const points = Array.from({ length: count }, (_, i) => ({
    x: radius * Math.cos(i * turn),
    y: radius * Math.sin(i * turn),
  }));
  return {
    type: "sketch",
    segments: points.map((p0, i) => {
      const p3 = points[(i + 1) % count]!;
      return {
        kind: "cubic" as const,
        p0,
        p1: { x: p0.x - handle * p0.y, y: p0.y + handle * p0.x },
        p2: { x: p3.x + handle * p3.y, y: p3.y - handle * p3.x },
        p3,
        ...(i === 0 && sharpness > 0 ? { startSharpness: sharpness } : {}),
      };
    }),
  };
}

function sketchTube(): IAutoMovieSurfaceNetwork {
  const sweep: IAutoMovieSweep = {
    spine: {
      points: [
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 0.5, z: 0 },
        { x: 0, y: 1, z: 0 },
      ],
      normal: { x: 0, y: 0, z: 1 },
    },
    stations: [
      { at: 0, section: circle(0.2, 4) },
      { at: 0.5, section: circle(0.3, 4) },
      { at: 1, section: circle(0.2, 4) },
    ],
    correspondence: "parameter",
  };
  const quarters: IAutoMovieSurfaceNetwork.IParameterRange[] = [
    { start: 0, end: 0.25 },
    { start: 0.25, end: 0.5 },
    { start: 0.5, end: 0.75 },
    { start: 0.75, end: 1 },
  ];
  const patches: IAutoMovieSurfaceNetwork.IPatch[] = quarters.map(
    (v, k) => ({
      type: "sweep" as const,
      name: `wall.${k}`,
      sweep: "tube",
      u: { start: 0, end: 1 },
      v,
      rows: fixed(ROWS),
      columns: fixed(COLUMNS),
      ...(k === 0 ? { semanticTag: "tube.patch" } : {}),
    }),
  );
  const ring = (u: number): IAutoMovieSurfaceNetworkSweepEdge[] =>
    quarters.map((q) => ({
      type: "sweep",
      sweep: "tube",
      from: { u, v: q.start },
      to: { u, v: q.end },
      segments: fixed(COLUMNS),
    }));
  return {
    sweeps: { tube: sweep },
    patches,
    rings: [
      { name: "bottom", edges: ring(0), semanticTag: "mouth" },
      { name: "top", edges: ring(1) },
      {
        name: "girth",
        edges: [
          {
            type: "sweep",
            sweep: "tube",
            from: { u: 0.5, v: 0 },
            to: { u: 0.5, v: 0.25 },
            segments: fixed(COLUMNS),
          },
          {
            type: "sweep",
            sweep: "tube",
            from: { u: 0.5, v: 0.25 },
            to: { u: 0.5, v: 0.5 },
            segments: fixed(COLUMNS),
          },
          {
            type: "sweep",
            sweep: "tube",
            from: { u: 0.5, v: 0.5 },
            to: { u: 0.5, v: 0.75 },
            segments: fixed(COLUMNS),
          },
          {
            type: "sweep",
            sweep: "tube",
            from: { u: 0.5, v: 0.75 },
            to: { u: 0.5, v: 1 },
            segments: fixed(COLUMNS),
          },
        ],
        perimeter: 2 * Math.PI * 0.25,
        semanticTag: "girth.loop",
      },
    ],
  };
}

describe("rigSurfaceNetwork surface compiler capabilities", () => {
  test("compiles sketch sections, creases, girth, semantic loops and a level-two stencil table", () => {
    const network = sketchTube();
    const rig = rigSurfaceNetwork({
      network,
      tier: "medium",
      subdivisionLevel: 2,
    });
    assert.deepEqual(
      sweepManifold({
        ...rig.cage,
        rings: { bottom: rig.cage.rings["bottom"]!, top: rig.cage.rings["top"]! },
      }),
      {
        wound: true,
        twoFaced: true,
        boundaryIsRings: true,
        fans: true,
      },
    );
    assert.ok(rig.cage.creases!.length > 0);
    assert.deepEqual(rig.cage.rings["bottom"], rig.cage.semanticLoops!["mouth"]);
    const table = rig.subdivision!;
    assert.equal(table.levels, 2);
    assert.equal(table.projectToLimit, true);
    assert.equal(table.semanticLoops["mouth"]!.length, rig.cage.rings["bottom"]!.length * 4);
    assert.equal(table.semanticLoops["girth.loop"]!.length, 64 * 4);
    assert.equal(
      table.semanticFaces!["tube.patch"]!.length,
      ROWS * COLUMNS * 16,
    );
    assert.notEqual(table.uvs, null);
    assert.equal(table.uvFaces!.length, table.quads.length);
    const positions = new Float64Array(3 * table.refinedVertexCount);
    const normals = new Float64Array(3 * table.refinedVertexCount);
    evaluateSubdivisionStencilTable(table, rig.cage.cage.positions, positions, normals);
    for (let i = 0; i < normals.length; i += 3)
      assert.ok(Number.isFinite(Math.hypot(normals[i]!, normals[i + 1]!, normals[i + 2]!)));
    // Creased fitted vertices reach their authoring targets through the limit table.
    let fitError: number = 0;
    for (const [v, fitted] of rig.cage.limitTargetMask.entries())
      if (fitted)
        for (let axis = 0; axis < 3; ++axis)
          fitError = Math.max(
            fitError,
            Math.abs(
              positions[3 * v + axis]! - rig.cage.targets[3 * v + axis]!,
            ),
          );
    assert.ok(nclose(fitError, 0, 1e-8), `fitted limit error ${fitError} m`);
    // The subdivision table agrees with direct Catmull-Clark on the same cage,
    // including the creases collected from the sharp sketch knot.
    const direct = subdivideSurface({
      cage: {
        positions: rig.cage.cage.positions,
        faces: rig.cage.cage.faces,
        uvs: rig.cage.cage.uvs,
        uvFaces: rig.cage.cage.uvFaces,
        creases: rig.cage.creases,
      },
      levels: 2,
    });
    for (let i = 0; i < positions.length; ++i)
      assert.ok(
        Math.abs(positions[i]! - direct.limitPositions[i]!) <= 1e-9,
        `limit position ${i}`,
      );
    // The independent garment-tape loop around the limit surface closes within 0.1 mm.
    const loop = table.semanticLoops["girth.loop"]!;
    let perimeter: number = 0;
    for (let k = 0; k < loop.length; ++k) {
      const a = 3 * loop[k]!;
      const b = 3 * loop[(k + 1) % loop.length]!;
      perimeter += Math.hypot(
        positions[a]! - positions[b]!,
        positions[a + 1]! - positions[b + 1]!,
        positions[a + 2]! - positions[b + 2]!,
      );
    }
    assert.ok(
      Math.abs(perimeter - 2 * Math.PI * 0.25) <= 0.0001,
      `girth perimeter ${perimeter}`,
    );
    // Editing cage controls reuses the fixed topology and table deterministically.
    const moved = rig.cage.cage.positions.map((value, i) =>
      i % 3 === 0 ? value * 1.1 : value,
    );
    const again = new Float64Array(3 * table.refinedVertexCount);
    evaluateSubdivisionStencilTable(table, moved, again);
    const repeated = new Float64Array(3 * table.refinedVertexCount);
    evaluateSubdivisionStencilTable(table, moved, repeated);
    assertArrayClose(repeated, again, 0, "deterministic snapped table");
    assertArrayDiffers(again, positions);
  });

  test("refuses invalid curve and ring sharpness and admits Infinity", () => {
    for (const sharpness of [
      -1,
      Number.NEGATIVE_INFINITY,
      11,
      Number.POSITIVE_INFINITY,
    ]) {
      const tube = sketchTube();
      tube.rings = tube.rings!.map((ring, k) =>
        k === 0 ? { ...ring, sharpness } : ring,
      );
      if (sharpness === Number.POSITIVE_INFINITY) {
        const rig = rigSurfaceNetwork({ network: tube, tier: "medium" });
        assert.ok(
          rig.cage.creases!.some((crease) => crease.sharpness === Infinity),
        );
        continue;
      }
      assert.throws(
        () => rigSurfaceNetwork({ network: tube, tier: "medium" }),
        /surface crease sharpness/,
      );

      const bottle = sweepBottle();
      const curveName: string = Object.keys(bottle.curves!)[0]!;
      bottle.curves![curveName] = {
        ...bottle.curves![curveName]!,
        sharpness,
      };
      assert.throws(
        () => rigSurfaceNetwork({ network: bottle, tier: "low" }),
        /surface crease sharpness/,
      );
    }
  });

  test("collects curve and ring sharpness and keeps Coons and bridge surfaces manifold", () => {
    const bottle = sweepBottle();
    const curveName: string = Object.keys(bottle.curves!)[0]!;
    bottle.curves![curveName] = {
      ...bottle.curves![curveName]!,
      sharpness: 10,
    };
    const mouth = bottle.rings![0]!;
    bottle.rings = [
      { ...mouth, sharpness: 2, semanticTag: "mouth" },
    ];
    const rig = rigSurfaceNetwork({
      network: bottle,
      tier: "low",
      subdivisionLevel: 1,
    });
    assert.deepEqual(sweepManifold(rig.cage), {
      wound: true,
      twoFaced: true,
      boundaryIsRings: true,
      fans: true,
    });
    assert.ok(rig.cage.creases!.some((crease) => crease.sharpness === 10));
    assert.ok(rig.cage.creases!.some((crease) => crease.sharpness === 2));
    assert.deepEqual(rig.cage.semanticLoops!["mouth"], rig.cage.rings["mouth"]);
    const table = rig.subdivision!;
    assert.equal(table.semanticLoops["mouth"]!.length, rig.cage.rings["mouth"]!.length * 2);
  });

  test("keeps a bridged branched body with curve and ring creases manifold and stencil-exact", () => {
    const network = sweepBranchedBody({ guides: false });
    network.curves!["fork"] = {
      ...network.curves!["fork"]!,
      sharpness: 5,
    };
    network.rings = network.rings!.map((ring) =>
      ring.name === "top.end" ? { ...ring, sharpness: 2, semanticTag: "crown" } : ring,
    );
    const rig = rigSurfaceNetwork({
      network,
      tier: "low",
      subdivisionLevel: 1,
    });
    assert.deepEqual(sweepManifold(rig.cage), {
      wound: true,
      twoFaced: true,
      boundaryIsRings: true,
      fans: true,
    });
    assert.ok(rig.cage.creases!.some((crease) => crease.sharpness === 5));
    assert.ok(rig.cage.creases!.some((crease) => crease.sharpness === 2));
    assert.deepEqual(rig.cage.semanticLoops!["crown"], rig.cage.rings["top.end"]);
    const table = rig.subdivision!;
    assert.equal(table.semanticLoops["crown"]!.length, rig.cage.rings["top.end"]!.length * 2);
    const positions = new Float64Array(3 * table.refinedVertexCount);
    evaluateSubdivisionStencilTable(table, rig.cage.cage.positions, positions);
    const direct = subdivideSurface({
      cage: {
        positions: rig.cage.cage.positions,
        faces: rig.cage.cage.faces,
        uvs: rig.cage.cage.uvs,
        uvFaces: rig.cage.cage.uvFaces,
        creases: rig.cage.creases,
      },
      levels: 1,
    });
    for (let i: number = 0; i < positions.length; ++i)
      assert.ok(
        Math.abs(positions[i]! - direct.limitPositions[i]!) <= 1e-9,
        `branched limit ${i}`,
      );
  });

  test("refines a transition-band tube with fixed topology and matching limit positions", () => {
    const rig = rigSurfaceNetwork({
      network: sweepTransitionTube(),
      tier: "low",
      subdivisionLevel: 1,
    });
    assert.deepEqual(sweepManifold(rig.cage), {
      wound: true,
      twoFaced: true,
      boundaryIsRings: true,
      fans: true,
    });
    const table = rig.subdivision!;
    const positions = new Float64Array(3 * table.refinedVertexCount);
    evaluateSubdivisionStencilTable(table, rig.cage.cage.positions, positions);
    const direct = subdivideSurface({
      cage: {
        positions: rig.cage.cage.positions,
        faces: rig.cage.cage.faces,
        uvs: rig.cage.cage.uvs,
        uvFaces: rig.cage.cage.uvFaces,
      },
      levels: 1,
    });
    for (let i: number = 0; i < positions.length; ++i)
      assert.ok(
        Math.abs(positions[i]! - direct.limitPositions[i]!) <= 1e-9,
        `transition limit ${i}`,
      );
  });
});
