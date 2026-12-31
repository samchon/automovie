import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentRoomFace,
  IAutoMovieEnvironmentTerrain,
  IAutoMovieHeightRule,
  IAutoMovieMedium,
  IAutoMoviePartSpace,
  IAutoMovieRigidTransform,
  IAutoMovieWorldBounds,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieGeometryEnvironment } from "../../environment/AutoMovieGeometryEnvironment";
import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import { expBinary64 } from "../binary64/binary64Operations/expBinary64";
import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { prepareLocalPoint } from "../rigid-transforms/rigidTransform";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import { dot } from "../vectors/vector3";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import { buildEnclosedRegion } from "./buildEnclosedRegion";
import { environmentFrame } from "./environmentFrame";

const ID_ROT = { x: 0, y: 0, z: 0, w: 1 } as const;
const ROT_Y_90 = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } as const;
const ROT_Y_45 = {
  x: 0,
  y: Math.sin(Math.PI / 8),
  z: 0,
  w: Math.cos(Math.PI / 8),
} as const;

function makeCubeFaces(
  cx: number,
  cy: number,
  cz: number,
  side: number,
): readonly IAutoMovieEnvironmentRoomFace[] {
  const h: number = side * 0.5;
  const x0: number = cx - h;
  const x1: number = cx + h;
  const y0: number = cy - h;
  const y1: number = cy + h;
  const z0: number = cz - h;
  const z1: number = cz + h;
  const emptyFace = { holes: [], material: null, behind: null, openings: [] } as const;
  return [
    {
      id: "floor",
      kind: "floor",
      normal: { x: 0, y: 1, z: 0 },
      ...emptyFace,
      outline: [
        { x: x0, y: y0, z: z0 },
        { x: x1, y: y0, z: z0 },
        { x: x1, y: y0, z: z1 },
        { x: x0, y: y0, z: z1 },
      ],
    },
    {
      id: "ceiling",
      kind: "ceiling",
      normal: { x: 0, y: -1, z: 0 },
      ...emptyFace,
      outline: [
        { x: x0, y: y1, z: z0 },
        { x: x0, y: y1, z: z1 },
        { x: x1, y: y1, z: z1 },
        { x: x1, y: y1, z: z0 },
      ],
    },
    {
      id: "west",
      kind: "wall",
      normal: { x: 1, y: 0, z: 0 },
      ...emptyFace,
      outline: [
        { x: x0, y: y0, z: z0 },
        { x: x0, y: y0, z: z1 },
        { x: x0, y: y1, z: z1 },
        { x: x0, y: y1, z: z0 },
      ],
    },
    {
      id: "east",
      kind: "wall",
      normal: { x: -1, y: 0, z: 0 },
      ...emptyFace,
      outline: [
        { x: x1, y: y0, z: z0 },
        { x: x1, y: y1, z: z0 },
        { x: x1, y: y1, z: z1 },
        { x: x1, y: y0, z: z1 },
      ],
    },
    {
      id: "south",
      kind: "wall",
      normal: { x: 0, y: 0, z: 1 },
      ...emptyFace,
      outline: [
        { x: x0, y: y0, z: z0 },
        { x: x0, y: y1, z: z0 },
        { x: x1, y: y1, z: z0 },
        { x: x1, y: y0, z: z0 },
      ],
    },
    {
      id: "north",
      kind: "wall",
      normal: { x: 0, y: 0, z: -1 },
      ...emptyFace,
      outline: [
        { x: x0, y: y0, z: z1 },
        { x: x1, y: y0, z: z1 },
        { x: x1, y: y1, z: z1 },
        { x: x0, y: y1, z: z1 },
      ],
    },
  ];
}

function makeRoomDescriptor(
  spaceId: string,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  minZ: number,
  maxZ: number,
  openSides: readonly AutoMovieGeometryEnvironment.IRoomOpenSide[] = [],
  onFacesRead?: () => void,
): AutoMovieGeometryEnvironment.IRoomRegionDescriptor {
  const cx: number = (minX + maxX) * 0.5;
  const cy: number = (minY + maxY) * 0.5;
  const cz: number = (minZ + maxZ) * 0.5;
  const side: number = maxX - minX;
  const faces: readonly IAutoMovieEnvironmentRoomFace[] = makeCubeFaces(cx, cy, cz, side);
  return {
    spaceId,
    path: [spaceId],
    bounds: {
      min: { x: minX, y: minY, z: minZ },
      max: { x: maxX, y: maxY, z: maxZ },
    },
    get faces() {
      onFacesRead?.();
      return faces;
    },
    openSides,
  };
}

describe("AutoMovieGeometryEnvironment public remediation controls", () => {
  it.each([0, 1])("keeps a backdrop crossing of half-width %s when the viewing limit squares to zero", (width) => {
    const result = AutoMovieGeometryEnvironment.checkBackdropDistance({
      bounds: { min: { x: -width, y: -1, z: -1 }, max: { x: width, y: 1, z: 1 } },
      minimumViewingDistance: 2 ** -600,
      samples: [{ time: 0, position: { x: -2, y: 0, z: 0 } }, { time: 4, position: { x: 2, y: 0, z: 0 } }],
    });
    assert.equal(result.minimumDistance, 0);
    assert.equal(result.ok, false);
    assert.deepEqual(result.breaches, [{ start: 2 - width, end: 2 + width, minimumDistance: 0 }]);
  });

  it.each([2 ** 600, Infinity])("preserves one metre of backdrop clearance under a limit of %s", (limit) => {
    const result = AutoMovieGeometryEnvironment.checkBackdropDistance({
      bounds: { min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: 1, z: 1 } },
      minimumViewingDistance: limit,
      samples: [{ time: 2, position: { x: -2, y: 2, z: 0 } }, { time: 6, position: { x: 2, y: 2, z: 0 } }],
    });
    assert.equal(result.minimumDistance, 1);
    assert.equal(result.ok, false);
    assert.deepEqual(result.breaches, [{ start: 2, end: 6, minimumDistance: 1 }]);
  });

  it("retains a grazing backdrop breach when its ends round to the same time", () => {
    const result = AutoMovieGeometryEnvironment.checkBackdropDistance({
      bounds: { min: { x: 0, y: -1, z: -1 }, max: { x: 0, y: 1, z: 1 } },
      minimumViewingDistance: 1 + Number.EPSILON,
      samples: [
        { time: 0, position: { x: -(2 ** 36), y: 2, z: 0 } },
        { time: 2, position: { x: 2 ** 36, y: 2, z: 0 } },
      ],
    });
    assert.equal(result.minimumDistance, 1);
    assert.equal(result.ok, false);
    assert.deepEqual(result.breaches, [{ start: 1, end: 1, minimumDistance: 1 }]);
  });

  it("checks backdrop distance across 2^-40 and 2^600 scales and separated high-time breaches", () => {
    for (const s of [1, Math.pow(2, -40), Math.pow(2, 600)]) {
      const res = AutoMovieGeometryEnvironment.checkBackdropDistance({
        bounds: {
          min: { x: -s, y: -s, z: -s },
          max: { x: s, y: s, z: s },
        },
        minimumViewingDistance: s,
        samples: [
          { time: 0, position: { x: -3 * s, y: 0, z: 0 } },
          { time: 1, position: { x: 3 * s, y: 0, z: 0 } },
        ],
      });
      assert.equal(res.ok, false);
      assert.equal(res.minimumDistance, 0);
      assert.equal(res.breaches.length, 1);
      assert.ok(Math.abs(res.breaches[0]!.start - 1 / 6) <= 1e-12);
      assert.ok(Math.abs(res.breaches[0]!.end - 5 / 6) <= 1e-12);
    }

    // Exact tangency (minimumDistance === minimumViewingDistance) has zero breaches.
    const tangent = AutoMovieGeometryEnvironment.checkBackdropDistance({
      bounds: { min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: 1, z: 1 } },
      minimumViewingDistance: 2,
      samples: [
        { time: 0, position: { x: -5, y: 0, z: 3 } },
        { time: 1, position: { x: 5, y: 0, z: 3 } },
      ],
    });
    assert.equal(tangent.ok, true);
    assert.equal(tangent.minimumDistance, 2);
    assert.equal(tangent.breaches.length, 0);

    // Two distinct breaches at large time offset (t = 1e6) separated by a real 1e-5 s clear gap
    // must NOT be falsely welded into one breach.
    const t0: number = 1_000_000;
    const gap: number = 1e-5;
    const separated = AutoMovieGeometryEnvironment.checkBackdropDistance({
      bounds: { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 1, z: 1 } },
      minimumViewingDistance: 1,
      samples: [
        { time: t0, position: { x: 0.5, y: 0.5, z: 1.5 } }, // breach 1 (d = 0.5)
        { time: t0 + 1, position: { x: 0.5, y: 0.5, z: 2.0 } }, // exits at t0 + 1 (d = 1.0)
        { time: t0 + 1 + gap, position: { x: 0.5, y: 0.5, z: 2.0 } }, // stays at d = 1.0 across gap
        { time: t0 + 2 + gap, position: { x: 0.5, y: 0.5, z: 1.5 } }, // breach 2 (d = 0.5)
      ],
    });
    assert.equal(separated.ok, false);
    assert.equal(separated.breaches.length, 2);
    assert.ok(separated.breaches[0]!.end < separated.breaches[1]!.start);
  });

  it("shares reachCones and prunes obstacles in evaluateSights()", () => {
    const regions = new Map<string, Parameters<typeof AutoMovieGeometryEnvironment.evaluateSights>[0]["resolveRegion"] extends (p: readonly [string, ...string[]]) => infer R ? NonNullable<R> : never>([
      ["eye", { spaceId: null, center: { x: 0, y: 1.5, z: 0 }, bounds: { min: { x: 0, y: 1.5, z: 0 }, max: { x: 0, y: 1.5, z: 0 } } }],
      ["target", {
        spaceId: null,
        center: { x: 0, y: 1.5, z: 10 },
        bounds: { min: { x: -1, y: 0.5, z: 10 }, max: { x: 1, y: 2.5, z: 10 } },
        face: {
          origin: { x: 0, y: 1.5, z: 10 },
          uAxis: { x: 1, y: 0, z: 0 },
          vAxis: { x: 0, y: 1, z: 0 },
          width: 2,
          height: 2,
        },
      }],
    ]);
    const sphereObstacle = {
      id: "ball",
      bounds: { min: { x: -0.5, y: 1.0, z: 4.5 }, max: { x: 0.5, y: 2.0, z: 5.5 } },
      kind: "sphere" as const,
      frame: { position: { x: 0, y: 1.5, z: 5 }, rotation: ID_ROT },
      radius: 0.5,
    };
    const distantBoxes = Array.from({ length: 12 }, (_, i) => ({
      id: `far-${i}`,
      bounds: { min: { x: 20 + i * 2, y: 0, z: 2 }, max: { x: 21 + i * 2, y: 2, z: 3 } },
      kind: "box" as const,
      frame: { position: { x: 20.5 + i * 2, y: 1, z: 2.5 }, rotation: ID_ROT },
      halfExtents: { x: 0.5, y: 1, z: 0.5 },
    }));
    const answers = AutoMovieGeometryEnvironment.evaluateSights({
      demands: [{ id: "see-around-ball", from: ["eye"], to: ["target"], bound: "at-least", share: 0.1 }],
      resolveRegion: (p) => regions.get(p[0]) ?? null,
      obstacles: [sphereObstacle, ...distantBoxes],
      gridSize: 8,
    });
    assert.equal(answers.length, 1);
    assert.equal(answers[0]!.raysCast, 64);
    assert.equal(answers[0]!.primaryBlocker, "ball");
    assert.ok(answers[0]!.share > 0 && answers[0]!.share < 1);
    assert.ok(answers[0]!.bounds.min <= answers[0]!.share && answers[0]!.share <= answers[0]!.bounds.max);
  });

  it("binds deep part-space chains linearly and handles exact repeat span floors", () => {
    const buildChain = (depth: number): IAutoMoviePartSpace => {
      let cur: IAutoMoviePartSpace = {
        type: "space",
        id: `leaf-${depth}`,
        places: [],
      };
      for (let i: number = depth - 1; i >= 0; --i) {
        cur = {
          type: "space",
          id: `node-${i}`,
          places: [],
          children: [{ name: `c-${i}`, space: cur, frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } }],
        };
      }
      return cur;
    };

    const bare64 = AutoMovieGeometryEnvironment.bindPartSpaceQuantities(buildChain(64));
    const bare128 = AutoMovieGeometryEnvironment.bindPartSpaceQuantities(buildChain(128));
    assert.equal(bare64.errors.length, 0);
    assert.equal(bare128.errors.length, 0);
    assert.equal(bare64.space.id, "node-0");
    assert.equal(bare128.space.id, "node-0");

    // Public expandPartSpaceRepeat controls (keys, count, exact span floor, invalid findings, N vs 2N).
    const dyadic = AutoMovieGeometryEnvironment.expandPartSpaceRepeat({
      span: { length: 0.75, spacing: 0.25 },
      relation: { type: "grid", columns: 3, stepX: 1, stepZ: 1 },
    });
    assert.equal(dyadic.errors.length, 0);
    assert.deepEqual(dyadic.keys, ["0", "1", "2"]);

    // Exact binary64 real floor via Shewchuk two-product:
    // fl(0.1) > 1/10 so 10 * fl(0.1) > 1 => exact floor(1 / fl(0.1)) === 9; 3 * fl(0.1) > fl(0.3) => 2.
    const exact10 = AutoMovieGeometryEnvironment.expandPartSpaceRepeat({
      span: { length: 1, spacing: 0.1 },
      relation: { type: "grid", columns: 1, stepX: 1, stepZ: 1 },
    });
    assert.equal(exact10.errors.length, 0);
    assert.equal(exact10.keys.length, 9);

    const exact03 = AutoMovieGeometryEnvironment.expandPartSpaceRepeat({
      span: { length: 0.3, spacing: 0.1 },
      relation: { type: "grid", columns: 1, stepX: 1, stepZ: 1 },
    });
    assert.equal(exact03.errors.length, 0);
    assert.equal(exact03.keys.length, 2);

    const badCount = AutoMovieGeometryEnvironment.expandPartSpaceRepeat({
      count: -3,
      relation: { type: "grid", columns: 1, stepX: 1, stepZ: 1 },
    });
    assert.equal(badCount.keys.length, 0);
    assert.equal(badCount.errors.length, 1);

    const dupKeys = AutoMovieGeometryEnvironment.expandPartSpaceRepeat({
      keys: ["a", "", "a", "b"],
      relation: { type: "grid", columns: 2, stepX: 1, stepZ: 1 },
    });
    assert.deepEqual(dupKeys.keys, ["a", "b"]);
    assert.equal(dupKeys.errors.length, 2);

    const n100 = AutoMovieGeometryEnvironment.expandPartSpaceRepeat({
      count: 100,
      keyPrefix: "k",
      relation: { type: "grid", columns: 10, stepX: 1, stepZ: 1 },
    });
    const n200 = AutoMovieGeometryEnvironment.expandPartSpaceRepeat({
      count: 200,
      keyPrefix: "k",
      relation: { type: "grid", columns: 10, stepX: 1, stepZ: 1 },
    });
    assert.equal(n100.keys.length, 100);
    assert.equal(n200.keys.length, 200);
  });

  it("avoids far-origin cancellation and rejects loaded decks without a bounded width", () => {
    for (const width of [0, -2, Infinity]) {
      const bad = AutoMovieGeometryEnvironment.prepareLoadedDeck({
        entryId: "bad-deck",
        spaceId: "bad-space",
        width,
        nodes: [
          { x: 0, y: 0, z: 0 },
          { x: 2, y: 0, z: 0 },
        ],
      });
      assert.equal(bad.success, false, String(width));
      assert.equal(bad.value, null);
    }

    // Far-origin bay: a = (2^50, 1/64, 0) -> b = (2^50 + 2, 65/64, 0).
    // Origin-intercept plane suffers catastrophic cancellation; bay-anchored heightfield stays exact.
    const x0: number = Math.pow(2, 50);
    const farDeck = AutoMovieGeometryEnvironment.prepareLoadedDeck({
      entryId: "far-deck",
      spaceId: "far-space",
      width: 2,
      nodes: [
        { x: x0, y: 1 / 64, z: 0 },
        { x: x0 + 2, y: 65 / 64, z: 0 },
      ],
    });
    assert.ok(farDeck.success);
    const mid = farDeck.value.ground({ spaceId: "far-space", x: x0 + 1, z: 0 });
    assert.ok(mid !== null);
    assert.ok(Math.abs(mid.height - 33 / 64) <= 1e-12);
    // Repeated reads remain identical.
    assert.equal(farDeck.value.ground({ spaceId: "far-space", x: x0 + 1, z: 0 })!.height, mid.height);
  });

  it("defers volume in prepareRoomLocator, handles extreme scales, and avoids transient BVH in roomOfPoint", () => {
    // 1. Far-origin cube at 1e9 m keeps exact volume 1.0 (first-vertex reference shift).
    const farFaces = makeCubeFaces(1e9, 1e9, 1e9, 1);
    const farMeasure = AutoMovieGeometryEnvironment.measureRoomFacesVolume(farFaces);
    assert.equal(farMeasure.enclosed, true);
    assert.ok(Math.abs(farMeasure.volumeCubicMeters - 1) <= 1e-9);

    // 2. Miniature cube of side 2^-15 m (volume 2^-45 m^3 < 1e-12) stays enclosed with exact volume!
    const side: number = Math.pow(2, -15);
    const miniFaces = makeCubeFaces(0, 0, 0, side);
    const miniMeasure = AutoMovieGeometryEnvironment.measureRoomFacesVolume(miniFaces);
    assert.equal(miniMeasure.enclosed, true);
    assert.ok(Math.abs(miniMeasure.volumeCubicMeters - Math.pow(2, -45)) <= Math.pow(2, -90));

    // 3. Deferred volume in prepareRoomLocator + frozen summary reuse + roomOfPoint face-read count.
    for (const count of [8, 16]) {
      let faceReads: number = 0;
      const rooms = Array.from({ length: count }, (_, i) =>
        makeRoomDescriptor(
          `r-${i}`,
          i * 10,
          i * 10 + 4,
          0,
          4,
          0,
          4,
          [],
          () => { ++faceReads; },
        ),
      );
      const locator = AutoMovieGeometryEnvironment.prepareRoomLocator(rooms);
      // Zero volume face reads during prep!
      assert.equal(faceReads, 0);
      // Miss reads 0 faces!
      assert.equal(locator.at({ x: -100, y: 1, z: 1 }), null);
      assert.equal(faceReads, 0);
      // Hit on r-0 computes volume once, then reuses frozen summary across repeated at() and measure().
      const hit = locator.at({ x: 2, y: 1.5, z: 2 });
      assert.deepEqual(hit, { spaceId: "r-0", enclosed: true });
      const readsAfterFirstHit: number = faceReads;
      assert.ok(readsAfterFirstHit >= 1);
      const m0 = locator.measure("r-0");
      const m1 = locator.measure("r-0");
      assert.equal(m0, m1);
      assert.equal(faceReads, readsAfterFirstHit);

      // One-shot roomOfPoint only reads faces for the winning room (never non-containing rooms!).
      faceReads = 0;
      const oneShot = AutoMovieGeometryEnvironment.roomOfPoint(rooms, { x: 2, y: 1.5, z: 2 });
      assert.deepEqual(oneShot, { spaceId: "r-0", enclosed: true });
      assert.ok(faceReads <= 3, `Expected O(1) face reads in roomOfPoint, got ${faceReads}`);
    }
  });

  it("selects the first room on a shared wall in both room readers and air", () => {
    const wall: number = 10_000_000;
    for (const first of [0, 1]) {
      const regions = [first, 1 - first].map((side, declarationIndex) => buildEnclosedRegion({
        spaceId: String(side), path: [String(side)], declarationIndex,
        spec: {
          extrude: { outline: { type: "rectangle", x: wall + 4 * (side - 1), z: 0, width: 4, depth: 4 }, height: 4 },
          air: { medium: { scattering: side + 1, absorption: 0, anisotropy: 0 } },
        },
      }).record);
      const descriptors = regions.map(({ spaceId, path, bounds, faces }) => ({
        spaceId, path, bounds, faces: faces.map((face) => ({ ...face, openings: [] })),
      }));
      const locator = AutoMovieGeometryEnvironment.prepareRoomLocator(descriptors);
      const air = AutoMovieGeometryEnvironment.prepareEnvironmentAir({ regions });
      assert.deepEqual(air.faults, []);
      for (const offset of [0, 1, -1, 0]) {
        const point = { x: wall + offset, y: 2, z: 2 };
        const chosen: number = offset === 0 ? first : offset > 0 ? 1 : 0;
        const spaceId: string = String(chosen);
        assert.deepEqual(locator.at(point), { spaceId, enclosed: true });
        assert.deepEqual(AutoMovieGeometryEnvironment.roomOfPoint(descriptors, point), locator.at(point));
        assert.equal(locator.measure(spaceId)!.volumeCubicMeters, 64);
        const medium = { scattering: chosen + 1, absorption: 0, anisotropy: 0 };
        assert.deepEqual(air.mediumAt(point), { spaceId, medium });
        assert.deepEqual(air.mediaFor(point).map(({ spaceId, medium }) => ({ spaceId, medium })), [{ spaceId, medium }]);
      }
    }
  });

  it("handles 2000-node riding chains iteratively and reuses order across instants", () => {
    const depth: number = 2000;
    const nodes: AutoMovieGeometryEnvironment.IRidingPlaceNode[] = Array.from(
      { length: depth },
      (_, i) => ({
        id: `p-${i}`,
        parent: i === 0 ? null : `p-${i - 1}`,
        part: i === 0 ? null : ["carrier"],
        port: null,
        restOffset: environmentFrame({ x: 1, y: 0, z: 0 }),
      }),
    );
    const ordered = AutoMovieGeometryEnvironment.orderRidingPlaces(nodes);
    assert.equal(ordered.errors.length, 0);
    assert.equal(ordered.cycles.length, 0);
    assert.equal(ordered.order.length, depth);
    assert.equal(ordered.order[0]!.id, "p-0");
    assert.equal(ordered.order[depth - 1]!.id, `p-${depth - 1}`);

    let composed: number = 0;
    const posed = AutoMovieGeometryEnvironment.poseRidingPlaces(
      ordered.order,
      () => environmentFrame(),
      () => { ++composed; },
    );
    assert.equal(composed, depth);
    assert.ok(Math.abs(posed.get(`p-${depth - 1}`)!.position.x - depth) <= 1e-9);
  });

  it("uses closed-form yaw and SAT OBB-vs-AABB clear areas in resolveSpaceStations()", () => {
    // 1. Exact +/-Z and tiny +/-X near -Z without trig cancellation.
    const anchors = new Map<string, IAutoMovieRigidTransform>([
      ["s/base", environmentFrame({ x: 0, y: 0, z: 0 })],
    ]);
    for (const [fx, fz] of [[0, 2], [0, -2], [1e-12, -2], [-1e-12, -2]] as const) {
      const res = AutoMovieGeometryEnvironment.resolveSpaceStations({
        stations: [{ id: "s", anchor: ["s", "base"], focus: { x: fx, y: 0, z: fz } }],
        anchors,
      });
      assert.equal(res.faults.length, 0);
      const fwd = rotateVector(res.stations[0]!.frame.rotation, { x: 0, y: 0, z: 1 });
      const r: number = Math.hypot(fx, fz);
      assert.ok(Math.abs(fwd.x - fx / r) <= 1e-12);
      assert.ok(Math.abs(fwd.z - fz / r) <= 1e-12);
    }

    // 2. A focus straight above gives no heading, so the station keeps the rotation of its anchor.
    //    A focus on a missing anchor is a fault, and the station keeps that rotation as well.
    const turned = new Map<string, IAutoMovieRigidTransform>([
      ["s/base", { position: { x: 0, y: 0, z: 0 }, rotation: ROT_Y_45 }],
    ]);
    for (const [focus, faults] of [[{ x: 0, y: 3, z: 0 }, 0], [["missing"], 1]] as const) {
      const kept = AutoMovieGeometryEnvironment.resolveSpaceStations({
        stations: [{ id: "s", anchor: ["s", "base"], focus }],
        anchors: turned,
      });
      assert.equal(kept.faults.length, faults);
      assert.deepEqual(kept.stations[0]!.frame.rotation, ROT_Y_45);
    }

    // 3. 45-deg rotated clearArea: solid sitting in empty AABB corner has 0 overlap (SAT OBB vs AABB!),
    //    while solid intruding into the rotated OBB reports positive overlap.
    const rotAnchors = new Map<string, IAutoMovieRigidTransform>([
      ["rot/base", { position: { x: 0, y: 0, z: 0 }, rotation: ROT_Y_45 }],
    ]);
    // 2x2 clear area rotated 45 deg: vertices at (+/-sqrt(2), 0), (0, +/-sqrt(2)).
    // World AABB spans [-sqrt(2), +sqrt(2)]^2, so (1.1, 1.1) is inside AABB but OUTSIDE rotated OBB!
    const emptyCornerSolid: { readonly id: string; readonly bounds: IAutoMovieWorldBounds } = {
      id: "corner-post",
      bounds: { min: { x: 1.05, y: 0, z: 1.05 }, max: { x: 1.35, y: 1.5, z: 1.35 } },
    };
    const trueIntruder: { readonly id: string; readonly bounds: IAutoMovieWorldBounds } = {
      id: "center-post",
      bounds: { min: { x: -0.1, y: 0, z: -0.1 }, max: { x: 0.1, y: 1.5, z: 0.1 } },
    };
    const satRes = AutoMovieGeometryEnvironment.resolveSpaceStations({
      stations: [{
        id: "rot",
        anchor: ["rot", "base"],
        clearArea: { width: 2, depth: 2, height: 2 },
      }],
      anchors: rotAnchors,
      solids: [emptyCornerSolid, trueIntruder],
    });
    assert.deepEqual(satRes.stations[0]!.overlaps.map((o) => o.solidId), ["center-post"]);
  });

  it("emits real blended border rules and actual crossing coordinates in reconcileTerrainBorders()", () => {
    const parcelA: IAutoMovieEnvironmentTerrain = {
      type: "terrain",
      width: 10,
      depth: 10,
      tolerance: 0.25,
      relief: { type: "plane", height: 0 },
      finish: { color: "#668855" },
      paths: [{
        id: "lane",
        width: 2,
        points: [{ type: "local", x: 0, z: 2 }, { type: "local", x: 10, z: 2 }],
        grade: { cut: 1, fill: 1 },
        finish: { color: "#aaaaaa" },
      }],
      borders: [{
        edge: "maxX",
        neighbor: ["b"],
        neighborEdge: "minX",
        heightRule: "blend",
        blendWidth: 2,
      }],
    };
    const parcelB: IAutoMovieEnvironmentTerrain = {
      type: "terrain",
      width: 10,
      depth: 10,
      tolerance: 0.25,
      relief: { type: "plane", height: 0.4 },
      finish: { color: "#668855" },
      paths: [{
        id: "lane",
        width: 2,
        points: [{ type: "local", x: 0, z: 2 }, { type: "local", x: 10, z: 2 }],
        grade: { cut: 1, fill: 1 },
        finish: { color: "#aaaaaa" },
      }],
    };
    let unusedRead: boolean = false;
    const unreferencedRule = Object.defineProperty(
      { kind: "constant" as const, value: 0 },
      "kind",
      {
        enumerable: true,
        get() {
          unusedRead = true;
          return "constant" as const;
        },
      },
    ) as unknown as IAutoMovieHeightRule;

    const out = AutoMovieGeometryEnvironment.reconcileTerrainBorders({
      parcels: [
        { id: "a", terrain: parcelA, frame: environmentFrame({ x: 0, y: 0, z: 0 }), rule: { kind: "plane", originHeight: 0, slopeX: 0, slopeZ: 0 } },
        { id: "b", terrain: parcelB, frame: environmentFrame({ x: 10, y: 0, z: 0 }), rule: { kind: "plane", originHeight: 0.4, slopeX: 0, slopeZ: 0 } },
        { id: "unused", terrain: { ...parcelB, paths: [] }, frame: environmentFrame({ x: 50, y: 0, z: 0 }), rule: unreferencedRule },
      ],
    });
    assert.equal(unusedRead, false, "unreferenced parcel rule must not be prepared");
    assert.equal(out.faults.length, 0);
    assert.ok(out.seams[0]!.remainingHeightDiff <= 1e-9);
    assert.ok(out.seams[0]!.remainingSlopeDiff <= 1e-9);

    // Verify reconciledRules ACTUALLY evaluate to 0.2 at the seam x=10 and unchanged outside blendWidth=2!
    const readerA = prepareGroundRule(out.reconciledRules.get("a")!);
    const readerB = prepareGroundRule(out.reconciledRules.get("b")!);
    assert.ok(Math.abs(readerA.height(10, 5) - 0.2) <= 1e-9);
    assert.ok(Math.abs(readerB.height(10, 5) - 0.2) <= 1e-9);
    assert.ok(Math.abs(readerA.height(5, 5) - 0.0) <= 1e-9);
    assert.ok(Math.abs(readerB.height(15, 5) - 0.4) <= 1e-9);

    // Path "lane" crosses at z=2, NOT midpoint z=5!
    const laneCont = out.continuations.find((c) => c.kind === "path" && c.name === "lane")!;
    assert.ok(Math.abs(laneCont.at.x - 10) <= 1e-9);
    assert.ok(Math.abs(laneCont.at.z - 2) <= 1e-9);
  });

  it("rotates wall release frames/bounds, rejects overlaps, and reuses static shapes in evaluateWallRelease()", () => {
    const wallOutline = [
      { x: 0, y: 0 },
      { x: 6, y: 0 },
      { x: 6, y: 3 },
      { x: 0, y: 3 },
    ] as const;
    const res = AutoMovieGeometryEnvironment.evaluateWallRelease({
      wallId: "east-wall",
      wallFrame: { position: { x: 10, y: 0, z: 0 }, rotation: ROT_Y_90 },
      wallOutline,
      wallThickness: 0.2,
      openings: [],
      releases: [
        {
          id: "panel-1",
          outline: [{ x: 1, y: 0.5 }, { x: 3, y: 0.5 }, { x: 3, y: 2.5 }, { x: 1, y: 2.5 }],
          densityKgPerM3: 1000,
        },
        {
          // Overlaps panel-1 -> must be rejected naming both ids!
          id: "panel-overlap",
          outline: [{ x: 2, y: 0.5 }, { x: 4, y: 0.5 }, { x: 4, y: 2.5 }, { x: 2, y: 2.5 }],
        },
        {
          // Extends outside wall -> must be rejected!
          id: "panel-outside",
          outline: [{ x: 5, y: 0.5 }, { x: 7, y: 0.5 }, { x: 7, y: 2.5 }, { x: 5, y: 2.5 }],
        },
      ],
    });
    assert.equal(res.pieces.length, 1);
    assert.equal(res.faults.length, 2);
    assert.ok(res.faults.some((f) => f.message.includes("panel-overlap") && f.message.includes("panel-1")));
    assert.ok(res.faults.some((f) => f.message.includes("panel-outside")));

    // Wall rotated +90 deg around Y maps local +X=(2, 1.5, 0) to world (10, 1.5, -2)!
    const piece = res.pieces[0]!;
    assert.ok(Math.abs(piece.frame.position.x - 10) <= 1e-9);
    assert.ok(Math.abs(piece.frame.position.y - 1.5) <= 1e-9);
    assert.ok(Math.abs(piece.frame.position.z - -2) <= 1e-9);
    // Rotated AABB spans x in [9.9, 10.1] (thickness), z in [-3, -1] (width 2)!
    assert.ok(Math.abs((piece.bounds.max.x - piece.bounds.min.x) - 0.2) <= 1e-9);
    assert.ok(Math.abs((piece.bounds.max.z - piece.bounds.min.z) - 2.0) <= 1e-9);
    // Portal inherits wall rotation.
    assert.deepEqual(piece.portal.frame.rotation, ROT_Y_90);

    // Repeated atInstant before release reuses the exact prebuilt static shape object (0 rebuilds).
    const stagedBody: IAutoMovieEnvironmentCollisionShape = {
      id: "staged-panel-1",
      entryId: "staged",
      partId: "panel-1",
      anchored: false,
      material: null,
      frame: piece.frame,
      bounds: piece.bounds,
      geometry: { kind: "box", halfExtents: { x: 1, y: 1, z: 0.1 } },
    };
    const reps = new Map([[piece.id, { from: 2, bodyShape: stagedBody }]]);
    const t0 = res.atInstant(0, reps);
    const t1 = res.atInstant(1, reps);
    assert.equal(t0.pieceObstacles[0], t1.pieceObstacles[0]);
    assert.equal(t0.drawnFaceAreaSquareMeters, 18);
    const t2 = res.atInstant(2, reps);
    assert.equal(t2.pieceObstacles[0], stagedBody);
    assert.equal(t2.drawnFaceAreaSquareMeters, 14);
  });

  it("admits a release only above the rounding area of the wall", () => {
    // On a unit square the weld is 1e-12 m along four sides of one metre each.
    const limit: number = 4e-12;
    const strip = (height: number) => [
      { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: height }, { x: 0, y: height },
    ];
    for (const height of [adjacentFloat64(limit, false), limit, adjacentFloat64(limit, true)]) {
      const result = AutoMovieGeometryEnvironment.evaluateWallRelease({
        wallId: "unit", wallFrame: environmentFrame(), wallThickness: 1, openings: [],
        wallOutline: strip(1), releases: [{ id: "edge", outline: strip(height) }],
      });
      assert.deepEqual(result.faults.map(({ segments }) => segments),
        height <= limit ? [["walls", "unit", "releases", "edge", "outline"]] : []);
      assert.deepEqual(result.pieces.map(({ areaSquareMeters }) => areaSquareMeters), height <= limit ? [] : [height]);
      assert.equal(result.remainingWallVolumeCubicMeters, height <= limit ? 1 : 1 - height);
    }
  });

  it("cuts the full wall thickness while leaving a released panel's notch free", () => {
    const wall = AutoMovieGeometryEnvironment.evaluateWallRelease({
      wallId: "wall", wallFrame: environmentFrame(), wallThickness: 0.5, openings: [],
      wallOutline: [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 4 }, { x: 0, y: 4 }],
      releases: [
        { id: "el", thickness: 0.25, densityKgPerM3: 40, outline: [
          { x: 1, y: 1 }, { x: 3, y: 1 }, { x: 3, y: 2 }, { x: 2, y: 2 }, { x: 2, y: 3 }, { x: 1, y: 3 },
        ] },
        { id: "crossed", thickness: 0, densityKgPerM3: -1, outline: [
          { x: 0, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }, { x: 2, y: 0 },
        ] },
      ],
    });
    assert.deepEqual(wall.faults.map(({ segments }) => segments),
      ["outline", "thickness", "densityKgPerM3"].map((field) => ["walls", "wall", "releases", "crossed", field]));
    assert.equal(wall.remainingWallVolumeCubicMeters, 6.5);
    assert.deepEqual(wall.pieces.map((piece) => [piece.releaseId, piece.volumeCubicMeters, piece.massKg]),
      [["el", 0.75, 30]]);
    const rest = wall.atInstant(0, new Map());
    const occupied = (x: number, y: number, z: number): boolean => rest.pieceObstacles.some(({ geometry, frame }) => {
      const p = prepareLocalPoint(frame)({ x, y, z });
      if (geometry.kind === "box") {
        const h = geometry.halfExtents;
        return Math.abs(p.x) <= h.x && Math.abs(p.y) <= h.y && Math.abs(p.z) <= h.z;
      }
      assert.equal(geometry.kind, "hull");
      return buildPhysicalHullFaces(geometry.points).faces.every((face) => dot(face.normal, p) <= face.offset);
    });
    assert.equal(occupied(2.5, 2.5, 0), false);
    assert.equal(occupied(2.5, 1.5, 0.1), true);
    assert.equal(occupied(1.5, 2.5, -0.1), true);
    assert.equal(occupied(1.5, 2.5, 0.2), false);
    const repeated = wall.atInstant(1, new Map());
    assert.equal(repeated.pieceMassKg, 30);
    for (const [i, shape] of rest.pieceObstacles.entries()) assert.equal(repeated.pieceObstacles[i], shape);
  });

  it("short-circuits panoramic null passes in prepareOccurrenceIndex()", () => {
    type Placement = IAutoMovieCompiledEnvironment["placements"][number];
    const placements: Placement[] = Array.from({ length: 16 }, (_, i) => ({
      id: `occ-${i}`,
      entryId: `occ-${i}`,
      path: [`occ-${i}`],
      iterations: [],
      frame: environmentFrame({ x: i * 10, y: 0, z: 0 }),
      model: null,
      bounds: { min: { x: i * 10 - 1, y: 0, z: -1 }, max: { x: i * 10 + 1, y: 2, z: 1 } },
      anchored: true,
      anchoredParts: [],
    }));
    const index = AutoMovieGeometryEnvironment.prepareOccurrenceIndex(placements);
    let reads: number = 0;
    const boundedFirst = index.selectForShot({
      passes: [
        { kind: "beauty", volume: { min: { x: -2, y: 0, z: -2 }, max: { x: 2, y: 3, z: 2 } } },
        { kind: "shadow", volume: null },
      ],
      onCandidateRead: () => { ++reads; },
    });
    assert.equal(reads, 0, "null panoramic pass must short-circuit with zero BVH candidate reads");
    assert.equal(boundedFirst.length, placements.length);

    const nullFirst = index.selectForShot({
      passes: [
        { kind: "shadow", volume: null },
        { kind: "beauty", volume: { min: { x: -2, y: 0, z: -2 }, max: { x: 2, y: 3, z: 2 } } },
      ],
    });
    assert.deepEqual(boundedFirst.map((p) => p.id), nullFirst.map((p) => p.id));
  });

  it("handles micro rays, >1e6 overhead cover, and order-independent non-transitive overlaps in prepareEnvironmentAir()", () => {
    const dense: IAutoMovieMedium = {
      scattering: Math.pow(2, 31),
      absorption: 0,
      anisotropy: 0,
    };
    const rA = buildEnclosedRegion({
      spaceId: "A",
      path: ["A"],
      declarationIndex: 0,
      spec: {
        extrude: { outline: { type: "rectangle", x: 0, z: 0, width: 10, depth: 10 }, height: 4 },
        air: { medium: dense, covered: true },
      },
    }).record;
    const rB = buildEnclosedRegion({
      spaceId: "B",
      path: ["B"],
      declarationIndex: 1,
      spec: {
        extrude: { outline: { type: "rectangle", x: 0, z: 0, width: 10, depth: 10 }, height: 4 },
        air: { medium: { scattering: 0.1, absorption: 0, anisotropy: 0 } },
      },
    }).record;
    const rC = buildEnclosedRegion({
      spaceId: "C",
      path: ["C"],
      declarationIndex: 2,
      spec: {
        inside: ["A"],
        extrude: { outline: { type: "rectangle", x: 0, z: 0, width: 10, depth: 10 }, height: 4 },
        air: { medium: { scattering: 0.2, absorption: 0, anisotropy: 0 } },
      },
    }).record;

    // 1. Microscopic 2^-31 m ray in 2^31 / m medium yields exact length = 2^-31 and transmittance = exp(-1).
    const airMicro = AutoMovieGeometryEnvironment.prepareEnvironmentAir({
      regions: [rA],
      ambientPrecipitation: { density: 0.01, sizeMeters: 0.002, speedMetersPerSecond: 6 },
    });
    const rayLen: number = Math.pow(2, -31);
    const micro = airMicro.intervalsAlongRay({ x: 1, y: 1, z: 1 }, { x: 1 + rayLen, y: 1, z: 1 });
    assert.equal(micro.length, rayLen);
    assert.ok(Math.abs(micro.transmittance - expBinary64(-1)) <= 1e-12);

    // 2. Point above y = 1e6 does NOT throw in collisionIndex and returns ambient precipitation.
    assert.ok(airMicro.precipitationAt({ x: 1, y: 2e6, z: 1 }) !== null);

    // 3. Non-transitive A(0), B(1), C(2, inside A): winner MUST be order-independent ("B").
    const orders: readonly (readonly IEnvironmentRegionRecord[])[] = [
      [rA, rB, rC],
      [rB, rC, rA],
      [rC, rA, rB],
    ];
    for (const perm of orders) {
      const air = AutoMovieGeometryEnvironment.prepareEnvironmentAir({ regions: perm });
      const at = air.mediumAt({ x: 5, y: 2, z: 5 });
      assert.equal(at.spaceId, "B");
    }
  });

  it("measures skew edge-edge separation, prunes floor triangles, and reports roughness cap in prepareHollowedMatter()", () => {
    // 1. Skew edge-to-edge separation: two triangles whose closest approach is strictly
    //    between edge midpoints (0, 0, 0) and (0, 1, 0), distance = 1.0, while all vertices
    //    are at distance >= sqrt(5) > 2.236!
    const regionA: IEnvironmentRegionRecord = {
      spaceId: "skew-a",
      path: ["skew-a"],
      inside: null,
      declarationIndex: 0,
      frame: environmentFrame(),
      bounds: { min: { x: -2, y: -1, z: -2 }, max: { x: 2, y: 2, z: 2 } },
      faces: [{
        id: "f-a",
        kind: "wall",
        normal: { x: 0, y: 1, z: 0 },
        holes: [],
        material: null,
        behind: null,
        openings: [],
        outline: [
          { x: -2, y: 0, z: 0 },
          { x: 2, y: 0, z: 0 },
          { x: 0, y: -1, z: 2 },
        ],
      }],
      openSides: [],
      enclosed: true,
      volumeCubicMeters: 0,
      surfaceSquareMeters: 0,
    };
    const regionB: IEnvironmentRegionRecord = {
      spaceId: "skew-b",
      path: ["skew-b"],
      inside: null,
      declarationIndex: 1,
      frame: environmentFrame(),
      bounds: { min: { x: -2, y: -1, z: -2 }, max: { x: 2, y: 2, z: 2 } },
      faces: [{
        id: "f-b",
        kind: "wall",
        normal: { x: 0, y: -1, z: 0 },
        holes: [],
        material: null,
        behind: null,
        openings: [],
        outline: [
          { x: 0, y: 1, z: -2 },
          { x: 0, y: 1, z: 2 },
          { x: 2, y: 2, z: 0 },
        ],
      }],
      openSides: [],
      enclosed: true,
      volumeCubicMeters: 0,
      surfaceSquareMeters: 0,
    };
    const skewOut = AutoMovieGeometryEnvironment.prepareHollowedMatter({
      hostId: "rock",
      hostBounds: { min: { x: -10, y: -10, z: -10 }, max: { x: 10, y: 10, z: 10 } },
      regions: [regionA, regionB],
      minThicknessMeters: 1.5,
    });
    assert.equal(skewOut.separations.length, 1);
    assert.ok(Math.abs(skewOut.separations[0]!.thicknessMeters - 1.0) <= 1e-9);
    assert.ok(skewOut.faults.some((f) => f.message.includes("below required 1.5 m")));

    // 2. Large rough floor: per-layer 2D XZ triangle index keeps floorAt O(1) at N vs 2N triangles.
    const triReads: number[] = [];
    for (const width of [20, 40]) {
      const hall = buildEnclosedRegion({
        spaceId: "hall",
        path: ["hall"],
        declarationIndex: 0,
        spec: {
          extrude: { outline: { type: "rectangle", x: 0, z: 0, width, depth: 10 }, base: 0, height: 4 },
        },
      }).record;
      const hm = AutoMovieGeometryEnvironment.prepareHollowedMatter({
        hostId: "hill",
        hostBounds: { min: { x: -5, y: -5, z: -5 }, max: { x: 50, y: 10, z: 20 } },
        regions: [hall],
        roughnessBySpaceId: new Map([["hall", { floor: { amplitude: 0.02, wavelength: 2 } }]]),
      });
      const sample = hm.floorAt({ x: 5, y: 1, z: 5 })!;
      triReads.push(sample.trianglesRead);
      assert.ok(sample.trianglesRead < hm.floorLayers[0]!.triangles.length);
    }
    assert.ok(triReads[0]! <= 8 && triReads[1]! <= 8);

    // 3. Microscopic wavelength exceeding MAX_ROUGH_SUBDIV emits a roughness-cap fault.
    const tinyWave = buildEnclosedRegion({
      spaceId: "capped",
      path: ["capped"],
      declarationIndex: 0,
      spec: {
        extrude: { outline: { type: "rectangle", x: 0, z: 0, width: 20, depth: 4 }, base: 0, height: 3 },
      },
    }).record;
    const cappedOut = AutoMovieGeometryEnvironment.prepareHollowedMatter({
      hostId: "hill",
      hostBounds: { min: { x: -5, y: -5, z: -5 }, max: { x: 30, y: 10, z: 10 } },
      regions: [tinyWave],
      roughnessBySpaceId: new Map([["capped", { floor: { amplitude: 0.02, wavelength: 0.05 } }]]),
    });
    assert.ok(cappedOut.faults.some((f) => f.message.includes("capped at")));
  });
});
