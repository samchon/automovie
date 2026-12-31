import type {
  IAutoMovieBuiltBoundary,
  IAutoMovieBuiltOpening,
  IAutoMovieBuiltSpace,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentSight,
  IAutoMovieSpaceLayer,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieGeometryEnvironment } from "../../environment/AutoMovieGeometryEnvironment";
import { digestTestContent } from "../test/model/digestTestContent";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import { environmentFrame } from "./environmentFrame";
import { environmentMass } from "./environmentMass";
import { environmentLayout } from "./environmentLayout";
import { evaluateDeclaredSights } from "./evaluateDeclaredSights";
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
  it.each([0, 10_000])("distinguishes looking into a solid from looking along its face at %i m", (x) => {
    const box = makeBoxObstacle("block", { x: x - 1, y: -1, z: -1 }, { x: x + 1, y: 1, z: 1 });
    const sphere: environmentSight.IObstacle = {
      id: "ball", kind: "sphere", radius: 1, bounds: box.bounds, frame: box.frame,
    };
    for (const obstacle of [box, sphere]) {
      for (const [start, end, offset, visible] of [
        [0, 3, 0, false], [0, 0.5, 0, false], [1, -3, 0, false],
        [1, 3, 0, true], [1, 1, 3, true], [1.01, 3, 0, true], [1.01, -3, 0, false],
      ] as const) {
        const eye = { x, y: start, z: 0 };
        const target = { x, y: end, z: offset };
        const [answer] = AutoMovieGeometryEnvironment.evaluateSights({
          obstacles: [obstacle],
          demands: [{ id: "point", from: ["eye"], to: ["target"], bound: "at-least", share: 1 }],
          resolveRegion: ([id]) => {
            const point = id === "eye" ? eye : target;
            return makeRegion(null, { min: point, max: point });
          },
        });
        assert.equal(answer!.primaryBlocker, visible ? null : obstacle.id);
        assert.equal(answer!.verdict, visible ? "met" : "broken");
        assert.deepEqual(answer!.bounds, { min: Number(visible), max: Number(visible) });
      }
      const eye = { x, y: 1, z: 0 };
      const [area] = AutoMovieGeometryEnvironment.evaluateSights({
        obstacles: [obstacle], gridSize: 2,
        demands: [{ id: "area", from: ["eye"], to: ["target"], bound: "at-least", share: 1 }],
        resolveRegion: ([id]) => id === "eye" ? makeRegion(null, { min: eye, max: eye }) : makeRegion(null, {
          min: { x: x - 0.25, y: -3, z: -0.25 }, max: { x: x + 0.25, y: -3, z: 0.25 },
        }),
      });
      assert.deepEqual(area!.bounds, { min: 0, max: 0 });
      assert.equal(area!.primaryBlocker, obstacle.id);
      assert.equal(area!.verdict, "broken");
    }
  });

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

    // Case F: Backdrop minimumViewingDistance reports exact breach interval and closest distance,
    // including segments whose endpoints both clear the limit while the interior enters the box.
    const backdropCheck = AutoMovieGeometryEnvironment.checkBackdropDistance({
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

    // Exact interior-crossing case: box [-1, 1]^3, limit 1 m, linear (-3,0,0) -> (3,0,0) over [0, 1].
    // Both endpoints sit 2 m away, yet the segment breaches on (1/6, 5/6) with exact minimum 0.
    const interiorCross = AutoMovieGeometryEnvironment.checkBackdropDistance({
      bounds: { min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: 1, z: 1 } },
      minimumViewingDistance: 1.0,
      samples: [
        { time: 0, position: { x: -3, y: 0, z: 0 } },
        { time: 1, position: { x: 3, y: 0, z: 0 } },
      ],
    });
    assert.equal(interiorCross.ok, false);
    assert.ok(Math.abs(interiorCross.minimumDistance) <= 1e-12);
    assert.equal(interiorCross.breaches.length, 1);
    assert.ok(Math.abs(interiorCross.breaches[0]!.start - 1 / 6) <= 1e-12);
    assert.ok(Math.abs(interiorCross.breaches[0]!.end - 5 / 6) <= 1e-12);
    assert.ok(Math.abs(interiorCross.breaches[0]!.minimumDistance) <= 1e-12);

    // Public entrypoint `evaluateSights` preserves zero-demand work.
    assert.deepEqual(
      AutoMovieGeometryEnvironment.evaluateSights({ demands: [], resolveRegion }),
      [],
    );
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

    // Second adversarial control: 16 thin 0.005 m opaque strips at z=1 aligned directly with
    // the 16 ray columns toward a 2 m square target at z=2 from eye (0, 0, 0).
    // Every center ray is blocked (share = 0), yet actual visibility is > 91%, so an "at-most" 10%
    // demand MUST return "undecided" (never "met") because unsampled cell area is uncertified.
    const strips: environmentSight.IObstacle[] = Array.from({ length: 16 }, (_, i) => {
      const cx: number = (i + 0.5) / 16 - 0.5;
      return makeBoxObstacle(
        `strip-${i}`,
        { x: cx - 0.0025, y: -2.0, z: 1.0 - 0.00005 },
        { x: cx + 0.0025, y: 2.0, z: 1.0 + 0.00005 },
      );
    });
    const stripRegions = new Map<string, environmentSight.IRegion>([
      ["origin-eye", { spaceId: null, center: { x: 0, y: 0, z: 0 }, bounds: { min: { x: 0, y: 0, z: 0 }, max: { x: 0, y: 0, z: 0 } } }],
      ["square-face", {
        spaceId: null,
        center: { x: 0, y: 0, z: 2 },
        bounds: { min: { x: -1, y: -1, z: 2 }, max: { x: 1, y: 1, z: 2 } },
        face: {
          origin: { x: 0, y: 0, z: 2 },
          uAxis: { x: 1, y: 0, z: 0 },
          vAxis: { x: 0, y: 1, z: 0 },
          width: 2,
          height: 2,
        },
      }],
    ]);
    const stripAnswers = AutoMovieGeometryEnvironment.evaluateSights({
      demands: [{
        id: "ten-percent-max",
        from: ["origin-eye"],
        to: ["square-face"],
        bound: "at-most",
        share: 0.1,
      }],
      resolveRegion: (p) => stripRegions.get(p[0]) ?? null,
      obstacles: strips,
      gridSize: 16,
    });
    assert.equal(stripAnswers[0]!.share, 0);
    assert.equal(stripAnswers[0]!.bounds.max, 1);
    assert.equal(stripAnswers[0]!.proven, false);
    assert.equal(stripAnswers[0]!.verdict, "undecided");
    assert.notEqual(stripAnswers[0]!.verdict, "met");

    // Third adversarial control: two separate portals (left and right) cover all 4 corners of
    // the target while leaving a central vertical gap between them. Same-cone containment must
    // refuse exactClear (bounds.min < 1) so the central gap cannot be falsely certified visible.
    const rA = boxSpace("splitA", -4, 4, -2, 2, -2, 2);
    const rB = boxSpace("splitB", -4, 4, -2, 2, 2, 6);
    const leftPortal = zWallOpening("left-slot", "splitA", "splitB", 2, -1.0, 0, 1.4, 3.0);
    const rightPortal = zWallOpening("right-slot", "splitA", "splitB", 2, 1.0, 0, 1.4, 3.0);
    const splitLayer: IAutoMovieSpaceLayer = {
      id: "split",
      units: [{ id: "split", spaces: ["splitA", "splitB"] }],
      spaces: [rA, rB],
      boundaries: [leftPortal.boundary, rightPortal.boundary],
      openings: [leftPortal.opening, rightPortal.opening],
      connectors: [],
      elements: [],
    };
    const splitRegions = new Map<string, environmentSight.IRegion>([
      ["eyeA", makeRegion("splitA", { min: { x: -0.01, y: -0.01, z: -0.01 }, max: { x: 0.01, y: 0.01, z: 0.01 } })],
      ["wideTarget", makeRegion("splitB", { min: { x: -2.0, y: -1.0, z: 4.0 }, max: { x: 2.0, y: 1.0, z: 4.1 } })],
    ]);
    const splitAnswers = AutoMovieGeometryEnvironment.evaluateSights({
      demands: [{ id: "full-view", from: ["eyeA"], to: ["wideTarget"], bound: "at-least", share: 1.0 }],
      layer: splitLayer,
      resolveRegion: (p) => splitRegions.get(p[0]) ?? null,
      gridSize: 16,
    });
    assert.ok(splitAnswers[0]!.bounds.min < 1, `Expected bounds.min < 1 with central wall pillar, got ${splitAnswers[0]!.bounds.min}`);
    assert.notEqual(splitAnswers[0]!.verdict, "met");
  });
});

const view: IAutoMovieEnvironmentSight = {
  id: "view", from: ["eye"], to: ["target"], bound: "at-least", share: 0.5,
};
function sightLayout() {
  const input: IEnvironmentInput = {
    scope: [], models: { next: new Map() },
    source: { type: "environment", id: "set", entries: [], sights: [view] },
  };
  const state = environmentLayout(input, digestTestContent, (f) => assert.fail(f));
  for (const [id, z] of [["eye",0],["target",10]] as const)
    state.anchors.push({ path: [id], frame: environmentFrame({x:0,y:1,z}) });
  return { input, state };
}

it("blocks sight through a ridge but admits a tunnel", () => {
  const { input, state } = sightLayout();
  function check(height: number, offset: number | null, count = 0) {
    const ring = (left: number, right: number, start: number, end: number) =>
      [{x:left,z:start},{x:right,z:start},{x:right,z:end},{x:left,z:end}];
    let visits = 0;
    const collisions = Array.from({ length: count + 1 }, (_, i): IAutoMovieEnvironmentCollisionShape => {
      const x = 10 * i;
      return {
        id: String(i), entryId: String(i), partId: null, material: null, anchored: true, frame: environmentFrame(),
        bounds: { min: { x: x - 2, y: 0, z: 0 }, max: { x: x + 2, y: height, z: 10 } },
        get geometry(): IAutoMovieEnvironmentCollisionShape["geometry"] {
          ++visits;
          return {
            kind: "ground", key: String(i), spaceId: "hill", surfaceId: "ridge",
            boundary: ring(x - 2, x + 2, 0, 10),
            holes: offset === null ? [] : [ring(x + offset - 0.2, x + offset + 0.2, 1, 9)],
            rule: { kind: "heightfield", originX: x - 2, originZ: 0, columns: 2, rows: 3,
              spacingX: 4, spacingZ: 5, samples: [0, 0, height, height, 0, 0] },
          };
        },
      };
    });
    const [answer] = evaluateDeclaredSights(input, { ...state, collisions }, []);
    assert.equal(visits, height >= 1 ? 1 : 0);
    return answer!;
  }
  for (const count of [8,16]) assert.deepEqual(check(3,null,count).bounds, {min:0,max:0});
  assert.equal(check(0.5,null).verdict,"met");
  assert.equal(check(3,0).verdict,"met");
  assert.equal(check(3,1).verdict,"broken");
  const hull: IAutoMovieEnvironmentCollisionShape = {
    id: "hull", entryId: "hull", partId: "body", material: null, anchored: true, frame: environmentFrame(),
    bounds: { min: { x: -1, y: 0, z: 4 }, max: { x: 1, y: 2, z: 6 } },
    geometry: { kind: "hull", points: [
      { x: -1, y: 0, z: 4 }, { x: 1, y: 0, z: 4 }, { x: 0, y: 2, z: 4 }, { x: 0, y: 1, z: 6 },
    ] },
  };
  const [answer] = evaluateDeclaredSights({
    ...input, source: { ...input.source, sights: [{ ...view, share: 0 }] },
  }, { ...state, collisions: [hull] }, []);
  assert.deepEqual(answer!.bounds, { min: 0, max: 1 });
  assert.equal(answer!.verdict, "met");
});

it("reads the booth choices for space sights", () => {
  const { input, state } = sightLayout();
  const demand = {...view, states:[{ time:"day" }]};
  for (const time of ["day","night","day"]) {
    const item = {demand,segments:["space","sights",0],activeState:{time}};
    const answers = evaluateDeclaredSights({...input,
      source:{...input.source,choices:{time:"night"},sights:[]},spaceSights:[item]}, state, []);
    assert.deepEqual(answers.map((a) => a.verdict),time === "day" ? ["met"] : []);
  }
});

it("counts obstacle visits for independent booths", () => {
  for (const n of [8,16]) {
    let reads: number = 0;
    let visits: number = 0;
    const obstacles = Array.from({length:n},(_,i) => {
      const box = makeBoxObstacle(String(i),{x:10*i-1,y:0,z:4},{x:10*i+1,y:2,z:5});
      return {...box,get bounds() { ++reads; return box.bounds; }};
    });
    const demands = obstacles.map(({id}) => ({
      ...view, id, from:["eye",id] as const, to:["target",id] as const, states:[{time:"day"}],
    }));
    function run(time: string) {
      return environmentSight({ demands, obstacles, activeState:{time},
        resolveRegion: ([id,index]) => {
          const p = {x:10*Number(index),y:1,z:id === "eye" ? 0 : 10};
          return makeRegion(null,{min:p,max:p});
        },onObstacleRead: () => { ++visits; } });
    }
    assert.ok(run("night").every((a) => a.skipped));
    assert.equal(reads,0);
    const answers = run("day");
    assert.equal(visits,n);
    assert.ok(reads <= 4*n);
    assert.ok(answers.every((a) => a.verdict === "broken" && a.raysCast === 1));
    assert.ok(n*n > 4*n);

    const {input,state} = sightLayout();
    let geometryReads = 0;
    let copies = 0;
    const collisions: IAutoMovieEnvironmentCollisionShape[] = obstacles.map((box) => ({
      id:box.id,entryId:box.id,partId:"body",frame:box.frame,bounds:box.bounds,anchored:true,material:null,
      get geometry() {
        ++geometryReads;
        return { kind: "box" as const, get halfExtents() { ++copies; return box.halfExtents!; } };
      },
    }));
    for (const {id} of obstacles) {
      for (const [end,z] of [["eye",0],["target",10]] as const)
        state.anchors.push({path:[end,id],frame:environmentFrame({x:10*Number(id),y:1,z})});
    }
    const read = (time: string, sights = demands) => evaluateDeclaredSights({
      ...input,source:{...input.source,choices:{time},sights},
    },{...state,collisions},[]);
    assert.deepEqual(read("night"),[]);
    assert.deepEqual(read("day", []), []);
    assert.equal(geometryReads,0);
    assert.equal(copies,0);
    const active = read("day");
    assert.equal(geometryReads,n);
    assert.equal(active.length,n);
    assert.ok(active.every((a) => a.verdict === "broken" && a.raysCast === 1));
    assert.deepEqual(read("night"),[]);
    assert.deepEqual(read("day"),active);
    assert.equal(geometryReads,2*n);
    assert.deepEqual(read("day", [...demands, ...demands]), [...active, ...active]);
    assert.equal(geometryReads,3*n);
    assert.equal(copies,3*n);
  }
});

it("excludes empty space between hidden signs", () => {
  const { input, state } = sightLayout();
  const signs = [-2,2].map((x) => ({
    id:String(x), entryId:"target", path:["target",String(x)] as const, iterations:[],
    frame:environmentFrame({x,y:1,z:10}), model:null, anchored:true, anchoredParts:[],
    bounds:{min:{x:x-0.1,y:0.9,z:9.99},max:{x:x+0.1,y:1.1,z:10.01}},
  }));
  const collisions: IAutoMovieEnvironmentCollisionShape[] = [-1,1].map((x) => ({
    id:String(x),entryId:"screen",partId:null,material:null,anchored:true,
    frame:environmentFrame({x,y:1,z:5}),geometry:{kind:"box",halfExtents:{x:0.1,y:0.2,z:0.01}},
    bounds:{min:{x:x-0.1,y:0.8,z:4.99},max:{x:x+0.1,y:1.2,z:5.01}},
  }));
  for (const placements of [signs,[...signs].reverse()]) {
    const [answer] = evaluateDeclaredSights(input,{...state,collisions,layout:{...state.layout,placements}},[]);
    assert.equal(answer!.verdict,"undecided");
    assert.deepEqual(answer!.bounds,{min:0,max:1});
    assert.equal(answer!.raysCast,0);
  }
});

it("keeps a clear ray through a framed window", () => {
  const { input, state } = sightLayout();
  const opening = zWallOpening("window","near","far",5,0,1,2,2);
  state.layers.push({ id:"house", units:[], spaces:[boxSpace("near",-2,2,0,2,0,5),boxSpace("far",-2,2,0,2,5,10)],
    boundaries:[opening.boundary], openings:[{...opening.opening,kind:"window",fill:"rim"}],
    elements:[],connectors:[] });
  const spaces = ["near","far"].map((id,i) => ({id:"house/"+id,path:[i ? "target" : "eye"] as const,surfaces:[]}));
  const layout = {...state.layout,spaces};
  const { scene } = environmentMass("window", {
    type: "mass", height: 2, finish: { color: "#ffffff" },
    outline: { type: "rectangle", x: -1, z: 4.98, width: 2, depth: 0.04 },
  });
  const glass = { ...scene.materials[0]!, id: "glass", opacity: 0.2 };
  const pane: IAutoMovieEnvironmentCollisionShape = {
    id: "pane", entryId: "house/rim", partId: "pane", anchored: true, material: null,
    frame: environmentFrame({ x: 0, y: 1, z: 5 }),
    geometry: { kind: "box", halfExtents: { x: 1, y: 1, z: 0.02 } },
    bounds: { min: { x: -1, y: 0, z: 4.98 }, max: { x: 1, y: 2, z: 5.02 } },
  };
  for (const spans of [[], [[-1,-0.8],[0.8,1]], [[-0.1,0.1]], [[-1,1]], [[-1,-0.001],[0.001,1]]] as const) {
    const parts = [{ ...scene.parts[0]!, id: "pane", material: glass.id }];
    const collisions: IAutoMovieEnvironmentCollisionShape[] = [pane];
    for (const [left, right] of spans) {
      const id = String(left);
      parts.push({ ...scene.parts[0]!, id, material: scene.materials[0]!.id });
      collisions.push({
        ...pane, id, partId: id, frame: environmentFrame({ x: (left + right) / 2, y: 1, z: 5 }),
        geometry: { kind: "box", halfExtents: { x: (right - left) / 2, y: 1, z: 0.02 } },
        bounds: { min: { x: left, y: 0, z: 4.98 }, max: { x: right, y: 2, z: 5.02 } },
      });
    }
    const model = { ...scene, parts, materials: [...scene.materials, glass] };
    const drawings = [{ placement: "house/rim", model }];
    const [answer] = evaluateDeclaredSights(input, { ...state, layout, collisions, drawings }, []);
    assert.equal(answer!.verdict, spans.some(([a,b]) => a < 0 && b > 0) ? "broken" : "met");
    assert.equal(answer!.raysCast, 1);
    assert.equal(state.portals.length, 0);
  }
});

it("certifies an unobstructed target quad in one whole-frustum test without per-cell obstacle rays", () => {
  let halfExtentReads = 0;
  // Target spans x in [-2, 2] at z = 10, so expandBounds(target.bounds, eye) covers x in [-2, 2], z in [0, 10].
  // At z = 1..1.5, the sight pyramid spans only |x| <= 0.3, so sideBox at x in [1.1, 1.9] passes broad-phase
  // boundsOverlap(obs.bounds, queryBounds) yet is cleanly outside the sight pyramid.
  const sideBox: environmentSight.IObstacle = {
    id: "side-pillar",
    kind: "box",
    frame: { position: { x: 1.5, y: 1, z: 1.25 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    bounds: { min: { x: 1.1, y: 0, z: 1.0 }, max: { x: 1.9, y: 2, z: 1.5 } },
    get halfExtents() {
      ++halfExtentReads;
      return { x: 0.4, y: 1, z: 0.25 };
    },
  };
  let rayCallbacks = 0;
  const [answer] = environmentSight({
    demands: [{ id: "clear-quad", from: ["eye"], to: ["target"], bound: "at-least", share: 0.9 }],
    gridSize: 16,
    obstacles: [sideBox],
    onRayCast: () => { ++rayCallbacks; },
    resolveRegion: (path) =>
      path[0] === "eye"
        ? { center: { x: 0, y: 1, z: 0 }, bounds: { min: { x: 0, y: 1, z: 0 }, max: { x: 0, y: 1, z: 0 } } }
        : {
            center: { x: 0, y: 1, z: 10 },
            bounds: { min: { x: -2, y: 0.8, z: 10 }, max: { x: 2, y: 1.2, z: 10 } },
            face: {
              origin: { x: 0, y: 1, z: 10 },
              uAxis: { x: 1, y: 0, z: 0 },
              vAxis: { x: 0, y: 1, z: 0 },
              width: 4,
              height: 0.4,
            },
          },
  });
  assert.equal(answer!.verdict, "met");
  assert.equal(answer!.share, 1);
  assert.deepEqual(answer!.bounds, { min: 1, max: 1 });
  assert.equal(answer!.proven, true);
  assert.equal(answer!.primaryBlocker, null);
  assert.equal(answer!.raysCast, 256);
  assert.equal(rayCallbacks, 256);
  // Whole-quad frustum certification proves the entire quad clear in O(1) without 545+ per-cell ray reads.
  assert.ok(halfExtentReads <= 4, `Expected O(1) obstacle reads via whole-quad proof, got ${halfExtentReads}`);
});
