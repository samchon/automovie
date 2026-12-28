import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieRoutePlan,
  IAutoMovieSurface,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { cosBinary64, hypotBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { pathNode } from "../path-tree/pathNode";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import { multiply } from "../rotation/quaternion/multiply";
import { prepareAxisAngle } from "../rotation/quaternion/prepareAxisAngle";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { planRoute } from "../route-plan/planRoute";
import { digestTestContent } from "../test/model/digestTestContent";
import type { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentGround } from "./environmentGround";
import { environmentLayout } from "./environmentLayout";
import { environmentPatch } from "./environmentPatch";
import { isUprightFrame, layerUpTurn, quaternionAngleDeg } from "./isUprightFrame";
import {
  checkGravitySlope,
  minimumRingFloors,
  planTurnedLayerRoute,
  prepareLayerGround,
  ringChordSagitta,
} from "./layerQuery";
import { placedModelPath } from "./placedModelPath";
import { planLinkRoute } from "./planLinkRoute";
import { routeLink } from "./routeLink";
import { walkableRegions } from "./walkableRegions";

const REST = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

const WALKER: IAutoMovieRoutePlan.IBody = {
  shapes: [{
    id: "body",
    kind: "capsule",
    material: "body",
    radius: 0.25,
    halfLength: 0.6,
    transform: { position: { x: 0, y: 0.85, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  }],
  contacts: [{ x: 0, z: 0 }],
  turning: { radius: 0, courses: [0] },
  slope: 0.4,
  step: 0.2,
  gap: 0.2,
};

function flatFloorModel(width: number, depth: number): IEnvironmentInput.IModel {
  return {
    publication: { key: `floor-${width}-${depth}`, model: { id: "deck", surfaces: {}, material: "concrete" } },
    scene: {
      id: "deck",
      name: null,
      materials: [],
      affordances: [],
      parts: [{
        id: "slab",
        name: null,
        material: null,
        attachedBone: null,
        transform: { ...REST, translation: { x: 0, y: -0.05, z: 0 } },
        geometry: { type: "primitive", shape: { type: "box", width, height: 0.1, depth } },
      }],
    },
    fixed: [],
    laws: [],
    solids: {},
    joints: [],
  } as unknown as IEnvironmentInput.IModel;
}

function flatSurface(width: number, depth: number): IAutoMovieSurface {
  const hw: number = width / 2;
  const hd: number = depth / 2;
  return {
    id: "floor",
    kind: "floor",
    height: { kind: "constant", value: 0 },
    polygon: [
      { x: -hw, y: 0, z: -hd },
      { x: hw, y: 0, z: -hd },
      { x: hw, y: 0, z: hd },
      { x: -hw, y: 0, z: hd },
    ],
  };
}

function buildRingState(
  radius: number,
  count: number,
): {
  readonly state: IEnvironmentState;
  readonly frames: readonly IAutoMovieRigidTransform[];
  readonly chordLength: number;
  readonly patchReadsBySpace: Map<string, number>;
} {
  const stepDeg: number = 360 / count;
  const halfRad: number = (stepDeg / 2) * DEG2RAD;
  const chordLength: number = 2 * radius * sinBinary64(halfRad);
  const apothem: number = radius * cosBinary64(halfRad);
  const rotateZ = prepareAxisAngle({ x: 0, y: 0, z: 1 });
  const frames: IAutoMovieRigidTransform[] = [];
  const deck = flatFloorModel(chordLength, 4);
  const DECK_REF = { type: "reference", target: "model", id: "deck" } as const;

  const layouts: NonNullable<IEnvironmentInput["layouts"]>[number][] = [];
  for (let i: number = 0; i < count; ++i) {
    const thetaDeg: number = i * stepDeg;
    const thetaRad: number = thetaDeg * DEG2RAD;
    // Segment i lies tangent to the ring of radius R in the XY plane, with local +Y pointing inward to the ring center (0, 0, 0).
    // At theta = 0 (bottom of ring): position = (0, -apothem, 0), rotation = identity (+Y points up toward center).
    const frame: IAutoMovieRigidTransform = {
      position: {
        x: apothem * sinBinary64(thetaRad),
        y: -apothem * cosBinary64(thetaRad),
        z: 0,
      },
      rotation: rotateZ(thetaDeg),
    };
    frames.push(frame);

    const models: IEnvironmentInput["models"] = { next: new Map() };
    pathNode(models, placedModelPath("deck", DECK_REF)).value = deck;
    const childSource: IAutoMovieEnvironmentDeclaration = {
      type: "environment",
      id: `seg_${i}`,
      entries: [{
        type: "place",
        id: "deck",
        content: {
          type: "object",
          model: DECK_REF,
          space: {
            id: "floor",
            surfaces: [flatSurface(chordLength, 4)],
            walkable: ["floor"],
          },
        },
      }],
    };
    layouts.push({
      path: [`seg_${i}`],
      frame,
      input: { scope: [], models, source: childSource },
    });
  }

  const faults: EnvironmentFault[] = [];
  const state = environmentLayout(
    {
      scope: [],
      models: { next: new Map() },
      source: { type: "environment", id: "ring", entries: [] },
      layouts,
    },
    digestTestContent,
    (fault) => { faults.push(fault); },
  );
  assert.deepEqual(faults, []);

  // Connect adjacent ring layers with directed links carrying `upTurn`.
  const portals: IAutoMovieEnvironmentRouteGraph.IPortal[] = [];
  for (let i: number = 0; i < count; ++i) {
    const spaceId: string = `ring/seg_${i}/deck/floor`;
    const toWorld = preparePoint(frames[i]!);
    const enterPortal: IAutoMovieEnvironmentRouteGraph.IPortal = {
      id: `${spaceId}/enter`,
      spaceId,
      kind: "landing",
      frame: { position: toWorld({ x: -chordLength / 2, y: 0, z: 0 }), rotation: frames[i]!.rotation },
      width: 3,
      height: 3,
    };
    const exitPortal: IAutoMovieEnvironmentRouteGraph.IPortal = {
      id: `${spaceId}/exit`,
      spaceId,
      kind: "landing",
      frame: { position: toWorld({ x: chordLength / 2, y: 0, z: 0 }), rotation: frames[i]!.rotation },
      width: 3,
      height: 3,
    };
    portals.push(enterPortal, exitPortal);
    state.portals.push(enterPortal, exitPortal);
  }
  for (let i: number = 0; i < count; ++i) {
    const next: number = (i + 1) % count;
    const fromPortal = portals[2 * i + 1]!;
    const toPortal = portals[2 * next]!;
    const upTurn = layerUpTurn(frames[i]!, frames[next]!);
    routeLink(
      state,
      `ring/seam/${i}`,
      fromPortal,
      toPortal,
      [{
        kind: "level",
        points: [fromPortal.frame.position, toPortal.frame.position],
        spaceId: fromPortal.spaceId,
        surfaceId: null,
        width: 3,
        height: 3,
        availableStart: null,
      }],
      "both",
      null,
      upTurn,
    );
  }

  // Instrument patch boundary getters to verify unvisited layers cause 0 patch reads.
  const patchReadsBySpace = new Map<string, number>();
  const instrumentedPatches = state.patches.map((patch) => {
    const rawBoundary = patch.support.boundary;
    const sid: string = patch.support.spaceId;
    return {
      ...patch,
      support: Object.defineProperty({ ...patch.support }, "boundary", {
        enumerable: true,
        get: () => {
          patchReadsBySpace.set(sid, (patchReadsBySpace.get(sid) ?? 0) + 1);
          return rawBoundary;
        },
      }),
    };
  });

  return {
    state: { ...state, patches: instrumentedPatches },
    frames,
    chordLength,
    patchReadsBySpace,
  };
}

describe("turnedLayer B4", () => {
  it("answers ground and route in the frame of a turned layer", () => {
    // 1. Numerical acceptance: 60 flat floors at R = 30 m -> 0.0411 m sagitta; 71 floors at R = 50 m for <= 0.05 m.
    const sagitta60: number = ringChordSagitta(30, 60);
    assert.ok(Math.abs(sagitta60 - 0.04111456) < 1e-6, `Expected ~0.0411 m, got ${sagitta60}`);
    assert.equal(minimumRingFloors(50, 0.05), 71);
    assert.ok(ringChordSagitta(50, 70) > 0.05);
    assert.ok(ringChordSagitta(50, 71) <= 0.05);

    // 2. Build 60-floor rotating ring of radius 30 m.
    const { state, frames, chordLength, patchReadsBySpace } = buildRingState(30, 60);
    assert.equal(state.layout.spaces.length, 60);
    // Upright bottom floor (i=0) omits `frame`; turned floors (i=1..59) carry `frame`.
    assert.equal(state.layout.spaces[0]!.frame, undefined);
    assert.ok(state.layout.spaces[15]!.frame !== undefined); // 90 deg wall
    assert.ok(state.layout.spaces[30]!.frame !== undefined); // 180 deg ceiling

    // Verify chord midpoints lie at exact sagitta 0.0411 m inside the R=30 m arc.
    const midDistanceFromOrigin = hypotBinary64(
      frames[15]!.position.x,
      frames[15]!.position.y,
      frames[15]!.position.z,
    );
    assert.ok(Math.abs((30 - midDistanceFromOrigin) - sagitta60) < 1e-12);

    // 3. Closed loop route around all 60 floors: turns add up to 360 deg and compose to identity.
    let totalTurnDeg: number = 0;
    let composedTurn: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const forwardSeams = state.links.filter(
      (link) => link.connectorId.startsWith("ring/seam/") && link.from.endsWith("/exit"),
    );
    assert.equal(forwardSeams.length, 60);
    for (const seam of forwardSeams) {
      assert.ok(seam.upTurn !== undefined);
      totalTurnDeg += quaternionAngleDeg(seam.upTurn!);
      composedTurn = multiply(seam.upTurn!, composedTurn);
    }
    assert.ok(Math.abs(totalTurnDeg - 360) < 1e-9, `Expected 360 deg loop turn, got ${totalTurnDeg}`);
    const returnedUp = rotateVector(composedTurn, { x: 0, y: 1, z: 0 });
    assert.ok(Math.abs(returnedUp.x) < 1e-12 && Math.abs(returnedUp.y - 1) < 1e-12 && Math.abs(returnedUp.z) < 1e-12);

    // Verify forward-only ring graph routes all 60 segments around the closed loop (two 30-segment halves).
    const fullLoopGraph: IAutoMovieEnvironmentRouteGraph = {
      portals: state.portals,
      links: forwardSeams,
    };
    const firstHalf = planLinkRoute({
      graph: fullLoopGraph,
      from: "ring/seg_0/deck/floor/exit",
      to: "ring/seg_30/deck/floor/enter",
      body: WALKER,
    });
    const secondHalf = planLinkRoute({
      graph: fullLoopGraph,
      from: "ring/seg_30/deck/floor/exit",
      to: "ring/seg_0/deck/floor/enter",
      body: WALKER,
    });
    assert.equal(firstHalf.success, true);
    assert.equal(secondHalf.success, true);
    assert.equal(firstHalf.value.pieces.length + secondHalf.value.pieces.length, 60);

    // 4. Ground query & walkable regions & turned-layer route on 90 deg wall (seg_15) and 180 deg ceiling (seg_30).
    const layerGround = prepareLayerGround(state);
    const wallSpaceId = "ring/seg_15/deck/floor";
    const wallFrame = frames[15]!;
    const wallCenter = preparePoint(wallFrame)({ x: 0, y: 0, z: 0 });
    const wallHit = layerGround({ spaceId: wallSpaceId, position: wallCenter });
    assert.ok(wallHit !== null);
    assert.ok(Math.abs(wallHit.position.x - wallCenter.x) < 1e-12);
    assert.ok(Math.abs(wallHit.position.y - wallCenter.y) < 1e-12);
    // At 90 deg around +Z, local +Y points along world (-1, 0, 0) toward ring center.
    assert.ok(Math.abs(wallHit.normal.x - (-1)) < 1e-12);
    assert.ok(Math.abs(wallHit.normal.y) < 1e-12);
    assert.ok(Math.abs(wallHit.normal.z) < 1e-12);

    const ceilSpaceId = "ring/seg_30/deck/floor";
    const ceilFrame = frames[30]!;
    const ceilCenter = preparePoint(ceilFrame)({ x: 0, y: 0, z: 0 });
    const ceilHit = layerGround({ spaceId: ceilSpaceId, position: ceilCenter });
    assert.ok(ceilHit !== null);
    // At 180 deg, local +Y points along world (0, -1, 0).
    assert.ok(Math.abs(ceilHit.normal.y - (-1)) < 1e-12);

    // Walkable regions on 90 deg wall return eroded world-space polygons on the vertical wall plane.
    const wallWalkable = walkableRegions(state, wallSpaceId, { radius: 0.3, height: 1.8 }, undefined, wallFrame);
    assert.equal(wallWalkable.regions.length, 1);
    assert.ok(wallWalkable.regions[0]!.boundary.every((pt) => Math.abs(pt.x - wallCenter.x) < 1e-9));

    // Route on 90 deg wall returns world coordinates & world rotations and reports gravity vs layer-up slope excess without moving body.
    const wallStart = preparePoint(wallFrame)({ x: -chordLength / 4, y: 0, z: 0 });
    const wallGoal = preparePoint(wallFrame)({ x: chordLength / 4, y: 0, z: 0 });
    const wallPlan = planTurnedLayerRoute({
      state,
      spaceId: wallSpaceId,
      from: { position: wallStart },
      to: { position: wallGoal },
      body: WALKER,
      spacing: 0.4,
      most: 64,
      gravity: { x: 0, y: -9.81, z: 0 },
      digest: digestTestContent,
    });
    assert.equal(wallPlan.result.success, true);
    assert.ok(wallPlan.result.value.pieces.length >= 1);
    const endPlace = wallPlan.result.value.pieces.at(-1)!.to;
    assert.ok(Math.abs(endPlace.position.x - wallGoal.x) < 1e-6);
    assert.ok(Math.abs(endPlace.position.y - wallGoal.y) < 1e-6);
    const bodyUpAtGoal = rotateVector(endPlace.rotation, { x: 0, y: 1, z: 0 });
    assert.ok(Math.abs(bodyUpAtGoal.x - (-1)) < 1e-9);
    // Staging gravity differs by 90 deg (> body.slope 0.4) -> reported without moving body!
    assert.ok(wallPlan.gravityFinding !== null);
    assert.equal(wallPlan.gravityFinding.kind, "gravity-slope");
    assert.ok(Math.abs(wallPlan.gravityFinding.angleDeg - 90) < 1e-9);

    // Aligned gravity produces no gravity-slope finding.
    assert.equal(checkGravitySlope(wallHit.layerUp, { x: 9.81, y: 0, z: 0 }, WALKER.slope), null);

    // 5. Work proof: unvisited layers (all 58 other floors) caused 0 patch reads!
    const touchedSpaces = [...patchReadsBySpace.keys()];
    assert.deepEqual(touchedSpaces.sort(), [ceilSpaceId, wallSpaceId].sort());
    assert.equal(patchReadsBySpace.size, 2);
  });

  it("keeps upright layers bit for bit equal and keeps terrain upright", () => {
    const models: IEnvironmentInput["models"] = { next: new Map() };
    const DECK_REF = { type: "reference", target: "model", id: "deck" } as const;
    pathNode(models, placedModelPath("deck", DECK_REF)).value = flatFloorModel(10, 10);
    const faults: EnvironmentFault[] = [];
    const state = environmentLayout(
      {
        scope: [],
        models,
        source: {
          type: "environment",
          id: "upright",
          entries: [
            {
              type: "place",
              id: "ground",
              content: {
                type: "terrain",
                width: 20,
                depth: 20,
                tolerance: 0.01,
                finish: { color: "#889900" },
                relief: { type: "plane", risePerX: 0.05 },
              },
            },
            {
              type: "place",
              id: "deck",
              place: { offset: { x: 5, y: 1, z: 5 } },
              content: {
                type: "object",
                model: DECK_REF,
                space: {
                  id: "top",
                  surfaces: [flatSurface(6, 6)],
                  walkable: ["floor"],
                },
              },
            },
          ],
        },
      },
      digestTestContent,
      (fault) => { faults.push(fault); },
    );
    assert.deepEqual(faults, []);
    // Upright spaces omit `frame`, and terrain always stays upright.
    assert.ok(state.layout.spaces.every((s) => s.frame === undefined));
    assert.equal(isUprightFrame({ position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }), true);
    assert.equal(layerUpTurn(undefined, { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }), undefined);

    // Ground, walkable, and route answers match baseline bit for bit.
    const groundA = environmentGround(state.patches, new Set(["upright/deck/top"]))({
      spaceId: "upright/deck/top",
      x: 5,
      z: 5,
    });
    const groundB = environmentGround(state.patches, new Set(["upright/deck/top"]), new Map())({
      spaceId: "upright/deck/top",
      x: 5,
      z: 5,
    });
    assert.deepEqual(groundA, groundB);

    const walkA = walkableRegions(state, "upright/deck/top", { radius: 0.25, height: 1.8 });
    const walkB = walkableRegions(state, "upright/deck/top", { radius: 0.25, height: 1.8 }, undefined, {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    });
    assert.deepEqual(walkA, walkB);

    const routeInput = {
      from: { position: { x: 3, y: 1, z: 5 } },
      to: { position: { x: 7, y: 1, z: 5 } },
      body: WALKER,
      spacing: 0.5,
      most: 64,
    };
    const direct = planRoute({
      scene: state.collisions.filter((s) => s.geometry.kind !== "ground" || s.geometry.spaceId === "upright/deck/top"),
      ...routeInput,
    });
    const viaLayer = planTurnedLayerRoute({
      state,
      spaceId: "upright/deck/top",
      ...routeInput,
      digest: digestTestContent,
    });
    assert.deepEqual(viaLayer.result, direct);

    // Terrain stays upright even if a tilted patch is attempted directly on a graded surface.
    const tiltedFrame = { position: { x: 0, y: 0, z: 0 }, rotation: prepareAxisAngle({ x: 1, y: 0, z: 0 })(45) };
    assert.throws(
      () => environmentPatch("hill", "hill", {
        id: "ground",
        kind: "terrain",
        polygon: [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 1, y: 0, z: 1 }],
        height: { kind: "graded", relief: { kind: "plane", originHeight: 0, slopeX: 0, slopeZ: 0 }, beds: [], paths: [] },
      } as unknown as IAutoMovieSurface, tiltedFrame, true, false, undefined, tiltedFrame),
      /world coordinates/,
    );
  });
});
