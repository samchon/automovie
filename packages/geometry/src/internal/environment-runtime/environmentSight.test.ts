import type {
  IAutoMovieBuiltBoundary,
  IAutoMovieBuiltOpening,
  IAutoMovieBuiltSpace,
  IAutoMovieEnvironmentSight,
  IAutoMovieSpaceLayer,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { environmentSight } from "./environmentSight";

const ID_ROT = { x: 0, y: 0, z: 0, w: 1 } as const;

function boxSpace(
  id: string,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  minZ: number,
  maxZ: number,
): IAutoMovieBuiltSpace {
  return {
    id,
    kind: "room",
    parent: null,
    cells: [{
      id: `${id}/0`,
      planes: [
        { normal: { x: -1, y: 0, z: 0 }, offset: -minX },
        { normal: { x: 1, y: 0, z: 0 }, offset: maxX },
        { normal: { x: 0, y: -1, z: 0 }, offset: -minY },
        { normal: { x: 0, y: 1, z: 0 }, offset: maxY },
        { normal: { x: 0, y: 0, z: -1 }, offset: -minZ },
        { normal: { x: 0, y: 0, z: 1 }, offset: maxZ },
      ],
    }],
  };
}

/**
 * Wall perpendicular to Z at `z` with an opening centered at `(cx, cy)` of `width x height`.
 */
function zWallOpening(
  id: string,
  fromSpace: string,
  toSpace: string,
  z: number,
  cx: number,
  cy: number,
  width: number,
  height: number,
): { readonly boundary: IAutoMovieBuiltBoundary; readonly opening: IAutoMovieBuiltOpening } {
  const hw: number = width / 2;
  const hh: number = height / 2;
  const boundaryId: string = `wall/${id}`;
  return {
    boundary: {
      id: boundaryId,
      kind: "wall",
      spaces: [fromSpace, toSpace],
      elements: [],
      face: {
        origin: { x: cx, y: cy, z },
        rotation: ID_ROT,
        thickness: 0.05,
        outline: [
          { x: -hw, y: -hh },
          { x: hw, y: -hh },
          { x: hw, y: hh },
          { x: -hw, y: hh },
        ],
      },
    },
    opening: {
      id,
      boundary: boundaryId,
      kind: "door",
      fill: null,
      profile: {
        outline: [
          { x: -hw, y: -hh },
          { x: hw, y: -hh },
          { x: hw, y: hh },
          { x: -hw, y: hh },
        ],
      },
    },
  };
}

/**
 * Wall perpendicular to X at `x` with an opening centered at `(cy, cz)` of `width x height`.
 */
function xWallOpening(
  id: string,
  fromSpace: string,
  toSpace: string,
  x: number,
  cy: number,
  cz: number,
  width: number,
  height: number,
): { readonly boundary: IAutoMovieBuiltBoundary; readonly opening: IAutoMovieBuiltOpening } {
  const hw: number = width / 2;
  const hh: number = height / 2;
  const boundaryId: string = `wall/${id}`;
  // Rotate +Z normal to +X: +90 deg around +Y => (0, sin(45), 0, cos(45)).
  const s: number = Math.SQRT1_2;
  return {
    boundary: {
      id: boundaryId,
      kind: "wall",
      spaces: [fromSpace, toSpace],
      elements: [],
      face: {
        origin: { x, y: cy, z: cz },
        rotation: { x: 0, y: s, z: 0, w: s },
        thickness: 0.05,
        outline: [
          { x: -hw, y: -hh },
          { x: hw, y: -hh },
          { x: hw, y: hh },
          { x: -hw, y: hh },
        ],
      },
    },
    opening: {
      id,
      boundary: boundaryId,
      kind: "door",
      fill: null,
      profile: {
        outline: [
          { x: -hw, y: -hh },
          { x: hw, y: -hh },
          { x: hw, y: hh },
          { x: -hw, y: hh },
        ],
      },
    },
  };
}

function makeBoxObstacle(
  id: string,
  min: IAutoMovieVector3,
  max: IAutoMovieVector3,
  options?: { readonly spaceId?: string; readonly transparent?: boolean },
): environmentSight.IObstacle {
  const center: IAutoMovieVector3 = {
    x: (min.x + max.x) / 2,
    y: (min.y + max.y) / 2,
    z: (min.z + max.z) / 2,
  };
  const halfExtents: IAutoMovieVector3 = {
    x: (max.x - min.x) / 2,
    y: (max.y - min.y) / 2,
    z: (max.z - min.z) / 2,
  };
  return {
    id,
    spaceId: options?.spaceId,
    transparent: options?.transparent,
    bounds: { min, max },
    kind: "box",
    frame: { position: center, rotation: ID_ROT },
    halfExtents,
  };
}

function makeRegion(
  spaceId: string | null,
  bounds: IAutoMovieWorldBounds,
): environmentSight.IRegion {
  return {
    spaceId,
    center: {
      x: (bounds.min.x + bounds.max.x) / 2,
      y: (bounds.min.y + bounds.max.y) / 2,
      z: (bounds.min.z + bounds.max.z) / 2,
    },
    bounds,
  };
}

describe("environmentSight D7", () => {
  it("measures a demanded sight through openings", () => {
    // 1. Three rooms in a row (z = [0..4], [4..8], [8..12]) with doors in line along x = 0.
    const r1 = boxSpace("room1", -3, 3, 0, 3, 0, 4);
    const r2 = boxSpace("room2", -3, 3, 0, 3, 4, 8);
    const r3 = boxSpace("room3", -3, 3, 0, 3, 8, 12);
    const d12 = zWallOpening("door12", "room1", "room2", 4, 0, 1.1, 1.2, 2.2);
    const d23 = zWallOpening("door23", "room2", "room3", 8, 0, 1.1, 1.2, 2.2);

    // Add a corner room off room2 (around a 90 deg corner at x = [3..7], z = [4..8]) with open door at x=3, z=6.
    const cornerRoom = boxSpace("corner", 3, 7, 0, 3, 4, 8);
    const dCorner = xWallOpening("doorCorner", "room2", "corner", 3, 1.1, 6, 1.0, 2.2);

    // Add 20 extra rooms chained behind a closed door off room2 to prove 0 extra rays / 0 extra solid reads.
    const hiddenSpaces: IAutoMovieBuiltSpace[] = [];
    const hiddenBoundaries: IAutoMovieBuiltBoundary[] = [];
    const hiddenOpenings: IAutoMovieBuiltOpening[] = [];
    const hiddenObstacles: environmentSight.IObstacle[] = [];
    for (let i: number = 0; i < 20; ++i) {
      const id = `vault_${i}`;
      const minX = -3 - (i + 1) * 4;
      const maxX = -3 - i * 4;
      hiddenSpaces.push(boxSpace(id, minX, maxX, 0, 3, 4, 8));
      const link = xWallOpening(
        `vault_door_${i}`,
        i === 0 ? "room2" : `vault_${i - 1}`,
        id,
        maxX,
        1.1,
        6,
        1.0,
        2.2,
      );
      hiddenBoundaries.push(link.boundary);
      hiddenOpenings.push(link.opening);
      hiddenObstacles.push(
        makeBoxObstacle(
          `vault_box_${i}`,
          { x: minX + 1, y: 0, z: 5 },
          { x: minX + 2, y: 2, z: 7 },
          { spaceId: id },
        ),
      );
    }

    const buildLayer = (includeVaults: boolean): IAutoMovieSpaceLayer => ({
      id: "suite",
      units: [{ id: "suite", spaces: ["room1", "room2", "room3", "corner"] }],
      spaces: [r1, r2, r3, cornerRoom, ...(includeVaults ? hiddenSpaces : [])],
      boundaries: [d12.boundary, d23.boundary, dCorner.boundary, ...(includeVaults ? hiddenBoundaries : [])],
      openings: [d12.opening, d23.opening, dCorner.opening, ...(includeVaults ? hiddenOpenings : [])],
      connectors: [],
      elements: [],
    });

    const regions = new Map<string, environmentSight.IRegion>([
      ["observer", makeRegion("room1", { min: { x: -0.05, y: 1.5, z: 1.0 }, max: { x: 0.05, y: 1.6, z: 1.1 } })],
      ["target", makeRegion("room3", { min: { x: -0.5, y: 0.5, z: 11.0 }, max: { x: 0.5, y: 1.5, z: 11.1 } })],
      ["cornerTarget", makeRegion("corner", { min: { x: 5.5, y: 0.5, z: 5.5 }, max: { x: 6.5, y: 1.5, z: 6.5 } })],
    ]);
    const resolveRegion = (path: readonly [string, ...string[]]) => regions.get(path[0]) ?? null;

    const seeThird: IAutoMovieEnvironmentSight = {
      id: "see-third",
      from: ["observer"],
      to: ["target"],
      bound: "at-least",
      share: 0.8,
    };
    const hideThird: IAutoMovieEnvironmentSight = {
      id: "hide-third",
      from: ["observer"],
      to: ["target"],
      bound: "at-most",
      share: 0,
    };
    const hideCorner: IAutoMovieEnvironmentSight = {
      id: "hide-corner",
      from: ["observer"],
      to: ["cornerTarget"],
      bound: "at-most",
      share: 0,
    };

    // Case A: Three rooms in a row, doors in line -> third is visible (`met`).
    // Corner room behind open doors (not in line) -> clipped to 0 (`met` for hidden!).
    let baseRays: number = 0;
    const baseAnswers = environmentSight({
      demands: [seeThird, hideCorner],
      layer: buildLayer(false),
      resolveRegion,
      openingStates: new Map([["vault_door_0", "closed-opaque"]]),
      onRayCast: () => { ++baseRays; },
    });
    assert.equal(baseAnswers[0]!.verdict, "met");
    assert.equal(baseAnswers[0]!.share, 1);
    assert.equal(baseAnswers[0]!.bounds.min, 1);
    assert.equal(baseAnswers[1]!.verdict, "met");
    assert.equal(baseAnswers[1]!.share, 0);
    assert.equal(baseAnswers[1]!.proven, true);
    assert.equal(baseAnswers[1]!.raysCast, 0);

    // Work proof: adding 20 rooms behind a closed door adds 0 rays and reads 0 vault solids.
    let withVaultRays: number = 0;
    let vaultObstaclesRead: number = 0;
    const vaultAnswers = environmentSight({
      demands: [seeThird],
      layer: buildLayer(true),
      resolveRegion,
      obstacles: hiddenObstacles,
      openingStates: new Map([["vault_door_0", "closed-opaque"]]),
      onRayCast: () => { ++withVaultRays; },
      onObstacleRead: (id) => { if (id.startsWith("vault_box_")) ++vaultObstaclesRead; },
    });
    assert.equal(vaultAnswers[0]!.verdict, "met");
    assert.equal(withVaultRays, baseRays);
    assert.equal(vaultObstaclesRead, 0);

    // Case B: Middle door closed opaque -> share of 0, proven (`met` for hidden, `broken` for visible, 0 rays).
    const closedAnswers = environmentSight({
      demands: [hideThird, seeThird],
      layer: buildLayer(false),
      resolveRegion,
      openingStates: new Map([["door23", "closed-opaque"]]),
    });
    assert.equal(closedAnswers[0]!.verdict, "met");
    assert.equal(closedAnswers[0]!.share, 0);
    assert.deepEqual(closedAnswers[0]!.bounds, { min: 0, max: 0 });
    assert.equal(closedAnswers[0]!.proven, true);
    assert.equal(closedAnswers[0]!.raysCast, 0);
    assert.equal(closedAnswers[1]!.verdict, "broken");
    assert.equal(closedAnswers[1]!.proven, true);

    // Transparent closed leaf does NOT occlude sight.
    const glassLeaf = makeBoxObstacle(
      "glass-door",
      { x: -0.6, y: 0, z: 7.95 },
      { x: 0.6, y: 2.2, z: 8.05 },
      { spaceId: "room2", transparent: true },
    );
    const glassAnswers = environmentSight({
      demands: [seeThird],
      layer: buildLayer(false),
      resolveRegion,
      obstacles: [glassLeaf],
      openingStates: new Map([["door23", "closed-transparent"]]),
    });
    assert.equal(glassAnswers[0]!.verdict, "met");
    assert.equal(glassAnswers[0]!.share, 1);

    // Case C: Target half covered by a straight screen -> 50% within stated bounds.
    const halfScreen = makeBoxObstacle(
      "half-screen",
      { x: -1.0, y: 0, z: 9.0 },
      { x: 0.0, y: 2.5, z: 9.1 },
      { spaceId: "room3" },
    );
    const halfAnswers = environmentSight({
      demands: [{ id: "half", from: ["observer"], to: ["target"], bound: "at-least", share: 0.4 }],
      layer: buildLayer(false),
      resolveRegion,
      obstacles: [halfScreen],
      gridSize: 16,
    });
    assert.equal(halfAnswers[0]!.share, 0.5);
    assert.ok(halfAnswers[0]!.bounds.min <= 0.5 && halfAnswers[0]!.bounds.max >= 0.5);
    assert.equal(halfAnswers[0]!.primaryBlocker, "half-screen");
    assert.equal(halfAnswers[0]!.verdict, "met");

    // Case D: Tiered hall — back row sees >= 80% of stage; raising front row by 0.4 m breaks demand & names front row.
    const hallRegions = new Map<string, environmentSight.IRegion>([
      ["back-row", makeRegion(null, { min: { x: -0.05, y: 1.5, z: 0 }, max: { x: 0.05, y: 1.6, z: 0.05 } })],
      ["stage", makeRegion(null, { min: { x: -2.0, y: 0.8, z: 10.0 }, max: { x: 2.0, y: 2.2, z: 10.1 } })],
    ]);
    const stageDemand: IAutoMovieEnvironmentSight = {
      id: "stage-view",
      from: ["back-row"],
      to: ["stage"],
      bound: "at-least",
      share: 0.8,
    };
    const frontRowBase = makeBoxObstacle(
      "front-row",
      { x: -3.0, y: 0, z: 2.0 },
      { x: 3.0, y: 1.35, z: 2.3 },
    );
    const frontRowRaised = makeBoxObstacle(
      "front-row",
      { x: -3.0, y: 0, z: 2.0 },
      { x: 3.0, y: 1.75, z: 2.3 }, // raised by 0.4 m
    );
    const beforeRaise = environmentSight({
      demands: [stageDemand],
      resolveRegion: (p) => hallRegions.get(p[0]) ?? null,
      obstacles: [frontRowBase],
      gridSize: 16,
    });
    const afterRaise = environmentSight({
      demands: [stageDemand],
      resolveRegion: (p) => hallRegions.get(p[0]) ?? null,
      obstacles: [frontRowRaised],
      gridSize: 16,
    });
    assert.equal(beforeRaise[0]!.verdict, "met");
    assert.equal(afterRaise[0]!.verdict, "broken");
    assert.equal(afterRaise[0]!.primaryBlocker, "front-row");

    // Case E: Place without sight demands does zero visibility work.
    let zeroWorkRays: number = 0;
    let zeroWorkOpenings: number = 0;
    const empty = environmentSight({
      demands: [],
      layer: buildLayer(true),
      resolveRegion,
      obstacles: hiddenObstacles,
      onRayCast: () => { ++zeroWorkRays; },
      onOpeningVisited: () => { ++zeroWorkOpenings; },
    });
    assert.deepEqual(empty, []);
    assert.equal(zeroWorkRays, 0);
    assert.equal(zeroWorkOpenings, 0);

    // Case F: Backdrop minimumViewingDistance reports exact breach interval and closest distance.
    const backdropCheck = environmentSight.checkBackdropDistance({
      bounds: { min: { x: -5, y: 0, z: 10 }, max: { x: 5, y: 4, z: 10.2 } },
      minimumViewingDistance: 4.0,
      samples: [
        { time: 0, position: { x: 0, y: 1.6, z: 4.0 } }, // dist 6.0
        { time: 1, position: { x: 0, y: 1.6, z: 6.0 } }, // dist 4.0 (threshold)
        { time: 2, position: { x: 0, y: 1.6, z: 7.5 } }, // dist 2.5 (breach!)
        { time: 3, position: { x: 0, y: 1.6, z: 5.0 } }, // dist 5.0
      ],
    });
    assert.equal(backdropCheck.ok, false);
    assert.ok(Math.abs(backdropCheck.minimumDistance - 2.5) <= 1e-12);
    assert.equal(backdropCheck.breaches.length, 1);
    assert.ok(Math.abs(backdropCheck.breaches[0]!.start - 1.0) <= 1e-12);
    assert.ok(Math.abs(backdropCheck.breaches[0]!.end - 2.6) <= 1e-12);
  });

  it("leaves a missed slit undecided", () => {
    // Two opaque screen panels separated by a 2 mm slit at x in [-0.001, 0.001].
    // With an even 16x16 stratified grid over x in [-1, 1], rays fall at x = +/- 0.0625, +/- 0.1875, ...
    // so NO ray hits the 2 mm slit — yet "hidden" (at-most 0) MUST answer `undecided`, NEVER `met`.
    const leftPanel = makeBoxObstacle(
      "screen-left",
      { x: -2.0, y: 0, z: 5.0 },
      { x: -0.001, y: 3.0, z: 5.1 },
    );
    const rightPanel = makeBoxObstacle(
      "screen-right",
      { x: 0.001, y: 0, z: 5.0 },
      { x: 2.0, y: 3.0, z: 5.1 },
    );
    const regions = new Map<string, environmentSight.IRegion>([
      ["eye", makeRegion(null, { min: { x: -0.01, y: 1.49, z: 0 }, max: { x: 0.01, y: 1.51, z: 0.02 } })],
      ["hidden-target", makeRegion(null, { min: { x: -1.0, y: 0.5, z: 8.0 }, max: { x: 1.0, y: 2.5, z: 8.1 } })],
    ]);

    const answers = environmentSight({
      demands: [{
        id: "must-be-hidden",
        from: ["eye"],
        to: ["hidden-target"],
        bound: "at-most",
        share: 0,
      }],
      resolveRegion: (p) => regions.get(p[0]) ?? null,
      obstacles: [leftPanel, rightPanel],
      gridSize: 16,
    });

    assert.equal(answers.length, 1);
    assert.equal(answers[0]!.share, 0);
    assert.equal(answers[0]!.proven, false);
    assert.ok(answers[0]!.bounds.max > 0);
    assert.equal(answers[0]!.verdict, "undecided");
    assert.notEqual(answers[0]!.verdict, "met");
  });
});
