import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { AutoMovieGeometryPartTolerance } from "../../model/AutoMovieGeometryPartTolerance";
import { AutoMovieGeometryTolerance } from "../../math/algebra/AutoMovieGeometryTolerance";

test("derives spatial tolerance from local rest extents, mechanism caps, and space fallback", (): void => {
  const boxPart = AutoMovieGeometryModel.assemblePart({
    id: "box",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: { type: "box", width: 0.4, height: 0.2, depth: 0.1 },
          material: "steel",
          color: "#808080",
          roughness: 0.4,
          weight: { type: "measured", kg: 1 },
        },
        ports: { base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" } },
      },
    },
  });
  assert.ok(boxPart.success);

  // Smallest positive local extent 0.4 m -> 0.5% = 0.002 m; default angle 0.5 deg.
  const basic = AutoMovieGeometryPartTolerance.measureSpatialTolerance({
    partModels: [boxPart.value],
    rigs: [],
    space: { occurrences: [], openings: [], ways: [] },
  });
  assert.deepEqual(basic, {
    distance: AutoMovieGeometryTolerance.positionTolerance(0.4),
    angle: AutoMovieGeometryTolerance.POLICY.maxRotationDegrees,
  });

  // Mechanism scales tighten linear and angular tolerances via slide travel, channel caps, and latch margins.
  const tightened = AutoMovieGeometryPartTolerance.measureSpatialTolerance({
    partModels: [boxPart.value],
    rigs: [
      {
        links: [
          {
            id: "base",
            mass: null,
            solids: [
              {
                kind: "cylinder",
                id: "drum",
                material: "steel",
                radius: 0.5,
                halfLength: 1.0,
                transform: {
                  position: { x: 100, y: 0, z: 0 },
                  rotation: { x: 0, y: 0, z: 0, w: 1 },
                },
              },
            ],
          },
        ],
        joints: [
          {
            id: "slider",
            parent: "base",
            child: "carriage",
            frame: {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
            motion: {
              type: "axes",
              axes: [
                {
                  id: "x",
                  motion: "slide",
                  direction: { x: 1, y: 0, z: 0 },
                  range: { least: 0, most: 0.2 },
                  rest: 0,
                },
              ],
            },
          },
          {
            id: "hinge",
            parent: "base",
            child: "door",
            frame: {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
            motion: {
              type: "axes",
              axes: [
                {
                  id: "y",
                  motion: "turn",
                  direction: { x: 0, y: 1, z: 0 },
                  range: { least: 0, most: 90 },
                  rest: 0,
                },
              ],
            },
          },
        ],
        channels: [
          { id: "latchPin", unit: "m", range: { least: 0, most: 0.02 }, rest: 0, tolerance: 0.0004 },
          { id: "dial", unit: "deg", range: { least: 0, most: 10 }, rest: 0, tolerance: 0.05 },
        ],
        couplings: [
          {
            type: "latch",
            id: "doorLatch",
            locked: { of: "hinge", axis: "y" },
            by: { of: "hinge", axis: "y" },
            free: { least: 0, most: 2 },
          },
        ],
      },
    ],
    space: { occurrences: [], openings: [], ways: [] },
  });
  assert.ok(tightened !== null);
  // Slide/channel min linear span is 0.02 m -> 0.5% = 0.0001 m (tighter than 0.0004 m cap).
  assert.ok(Math.abs(tightened.distance - 0.0001) <= 1e-12);
  // Dial channel tolerance 0.05 deg is tighter than latch angular margin 2 * 0.1 = 0.2 deg and 0.5 deg policy.
  assert.ok(Math.abs(tightened.angle - 0.05) <= 1e-12);

  // Fallback to space occurrences only when all bodies have zero extent; returns null when everything is empty.
  const fromSpace = AutoMovieGeometryPartTolerance.measureSpatialTolerance({
    partModels: [null],
    rigs: [],
    space: {
      occurrences: [
        {
          id: "fixture",
          partModel: "box",
          frame: {
            translation: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
          compiled: boxPart.value,
          uses: {},
        } as never,
      ],
      openings: [],
      ways: [],
    },
  });
  assert.deepEqual(fromSpace, basic);

  assert.equal(
    AutoMovieGeometryPartTolerance.measureSpatialTolerance({
      partModels: [null],
      rigs: [],
      space: { occurrences: [], openings: [], ways: [] },
    }),
    null,
  );
});

test.each([16, 32])(
  "deduplicates %i shared compiled models and space sections, skips space reads when bodies suffice, and matches rotated mesh bounds",
  (n): void => {
    const assembled = AutoMovieGeometryModel.assemblePart({
      id: "shared-box",
      root: {
        part: {
          type: "leaf",
          element: {
            shape: { type: "box", width: 0.5, height: 0.3, depth: 0.2 },
            material: "steel",
            color: "#808080",
            roughness: 0.4,
            weight: { type: "measured", kg: 1 },
          },
          ports: { base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" } },
        },
      },
    });
    assert.ok(assembled.success);

    // 1. Repeated compiled model in partModels is scanned exactly once (1 vs n).
    let partSceneReads: number = 0;
    const watchedCompiled = {
      ...assembled.value,
      get scene() {
        ++partSceneReads;
        return assembled.value.scene;
      },
    };
    let spaceReads: number = 0;
    const watchedSpace = {
      get occurrences() {
        ++spaceReads;
        return [];
      },
      get openings() {
        ++spaceReads;
        return [];
      },
      get ways() {
        ++spaceReads;
        return [];
      },
    };
    const fromParts = AutoMovieGeometryPartTolerance.measureSpatialTolerance({
      partModels: Array.from({ length: n }, () => watchedCompiled),
      rigs: [],
      space: watchedSpace,
    });
    assert.deepEqual(fromParts, {
      distance: AutoMovieGeometryTolerance.positionTolerance(0.5),
      angle: AutoMovieGeometryTolerance.POLICY.maxRotationDegrees,
    });
    assert.equal(partSceneReads, 1);
    // Space fallback is never read when bodies already establish a positive extent.
    assert.equal(spaceReads, 0);

    // 2. Repeated shared occurrences and shared way sections in space fallback each scan once (1 vs n).
    let occSceneReads: number = 0;
    const watchedOccCompiled = {
      ...assembled.value,
      get scene() {
        ++occSceneReads;
        return assembled.value.scene;
      },
    };
    let secSceneReads: number = 0;
    const sharedSection = {
      source: { id: "rail" },
      get scene() {
        ++secSceneReads;
        return assembled.value.scene;
      },
      shapes: [],
    };
    const fromSpace = AutoMovieGeometryPartTolerance.measureSpatialTolerance({
      partModels: [null],
      rigs: [],
      space: {
        occurrences: Array.from({ length: n }, (_, i) => ({
          id: `occ_${i}`,
          partModel: "shared-box",
          frame: { translation: { x: i * 10, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          compiled: watchedOccCompiled,
          uses: {},
        })) as never,
        openings: [],
        ways: Array.from({ length: n }, (_, i) => ({
          path: [`w_${i}`],
          track: { id: `w_${i}` },
          sections: [sharedSection],
        })) as never,
      },
    });
    assert.deepEqual(fromSpace, fromParts);
    assert.equal(occSceneReads, 1);
    assert.equal(secSceneReads, 1);

    // 3. Rotated & far-translated mesh rig solid keeps exact local extent (world-translation invariant) + edit/undo parity.
    const halfSqrt2: number = Math.SQRT1_2;
    const makeMeshRig = (tx: number, lengthX: number) => ({
      links: [
        {
          id: "root",
          mass: null,
          solids: [
            {
              kind: "mesh" as const,
              id: "blade",
              closed: false,
              material: "steel",
              positions: new Float64Array([
                0, 0, 0,
                lengthX, 0, 0,
                0, 0.2, 0,
              ]),
              indices: new Uint32Array([0, 1, 2]),
              transform: {
                position: { x: tx, y: -50, z: 200 },
                rotation: { x: 0, y: 0, z: halfSqrt2, w: halfSqrt2 },
              },
            },
          ],
        },
      ],
      joints: [],
    });
    const r0 = AutoMovieGeometryPartTolerance.measureSpatialTolerance({
      partModels: [],
      rigs: [makeMeshRig(0, 0.6)],
      space: { occurrences: [], openings: [], ways: [] },
    });
    const rShifted = AutoMovieGeometryPartTolerance.measureSpatialTolerance({
      partModels: [],
      rigs: [makeMeshRig(1000, 0.6)],
      space: { occurrences: [], openings: [], ways: [] },
    });
    const rEdited = AutoMovieGeometryPartTolerance.measureSpatialTolerance({
      partModels: [],
      rigs: [makeMeshRig(0, 0.3)],
      space: { occurrences: [], openings: [], ways: [] },
    });
    const rUndone = AutoMovieGeometryPartTolerance.measureSpatialTolerance({
      partModels: [],
      rigs: [makeMeshRig(0, 0.6)],
      space: { occurrences: [], openings: [], ways: [] },
    });
    assert.ok(r0 !== null && rShifted !== null && rEdited !== null && rUndone !== null);
    assert.ok(Math.abs(r0.distance - AutoMovieGeometryTolerance.positionTolerance(0.6)) <= 1e-12);
    assert.ok(Math.abs(rShifted.distance - r0.distance) <= 1e-12);
    assert.ok(Math.abs(rEdited.distance - AutoMovieGeometryTolerance.positionTolerance(0.3)) <= 1e-12);
    assert.deepEqual(rUndone, r0);
  },
);
