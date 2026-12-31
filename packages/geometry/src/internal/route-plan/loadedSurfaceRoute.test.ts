import type {
  IAutoMovieRoutePlan,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieGeometryEnvironment } from "../../environment/AutoMovieGeometryEnvironment";
import { hypotBinary64, logBinary64 } from "../binary64/binary64Operations";
import { environmentGround } from "../environment-runtime/environmentGround";
import { loadedDeckGround } from "../environment-runtime/loadedDeckGround";
import { digestTestContent } from "../test/model/digestTestContent";
import { planRoute } from "./planRoute";

/**
 * Exact discrete pin-jointed cable equilibrium for a span of `L` metres with fixed
 * segment lengths and vertical nodal loads (matching Physics F21 #8798 bridge spec
 * without importing Physics).
 */
function solveDiscreteBridgeNodes(
  span: number,
  segmentLengths: readonly number[],
  interiorLoads: readonly number[],
): { readonly nodes: readonly IAutoMovieVector3[]; readonly maxBaySlope: number } {
  const n: number = segmentLengths.length;
  const totalLoad: number = interiorLoads.reduce((sum, f) => sum + f, 0);
  // Compute cumulative shear V_i(R_L) = R_L - sum_{k < i} F_k; solve (H, R_L) by 2D Newton
  // so sum dx_i = span and sum dy_i = 0.
  let H: number = 5000;
  let rLeft: number = totalLoad / 2;

  for (let iter: number = 0; iter < 60; ++iter) {
    let sumX: number = 0;
    let sumY: number = 0;
    let dXdH: number = 0;
    let dXdR: number = 0;
    let dYdH: number = 0;
    let dYdR: number = 0;
    let shear: number = rLeft;

    for (let i: number = 0; i < n; ++i) {
      if (i > 0) shear -= interiorLoads[i - 1]!;
      const len: number = segmentLengths[i]!;
      const t: number = hypotBinary64(H, shear);
      const t3: number = t * t * t;
      // Tangent along segment i is (H/T, -shear/T) since anchor pulls upward (+R_L) -> cable slopes downward.
      sumX += (len * H) / t;
      sumY += -(len * shear) / t;
      dXdH += (len * shear * shear) / t3;
      dXdR += -(len * H * shear) / t3;
      dYdH += (len * H * shear) / t3;
      dYdR += -(len * H * H) / t3;
    }

    const fx: number = sumX - span;
    const fy: number = sumY;
    if (Math.abs(fx) < 1e-13 && Math.abs(fy) < 1e-13) break;
    const det: number = dXdH * dYdR - dXdR * dYdH;
    H -= (fx * dYdR - fy * dXdR) / det;
    rLeft -= (dXdH * fy - dYdH * fx) / det;
  }

  const nodes: IAutoMovieVector3[] = [{ x: 0, y: 0, z: 0 }];
  let x: number = 0;
  let y: number = 0;
  let shear: number = rLeft;
  let maxBaySlope: number = 0;
  for (let i: number = 0; i < n; ++i) {
    if (i > 0) shear -= interiorLoads[i - 1]!;
    const len: number = segmentLengths[i]!;
    const t: number = hypotBinary64(H, shear);
    const dx: number = (len * H) / t;
    const dy: number = -(len * shear) / t;
    x += dx;
    y += dy;
    maxBaySlope = Math.max(maxBaySlope, Math.abs(dy / dx));
    nodes.push({ x, y, z: 0 });
  }
  return { nodes, maxBaySlope };
}

function sampleSpineHeight(nodes: readonly IAutoMovieVector3[], x: number): number {
  for (let i: number = 0; i < nodes.length - 1; ++i) {
    const a = nodes[i]!;
    const b = nodes[i + 1]!;
    if (x >= a.x - 1e-9 && x <= b.x + 1e-9) {
      const share: number = (x - a.x) / (b.x - a.x);
      return a.y + share * (b.y - a.y);
    }
  }
  throw new RangeError(`x=${x} outside bridge span`);
}

function makeWalker(slope: number): IAutoMovieRoutePlan.IBody {
  return {
    shapes: [{
      id: "body",
      kind: "capsule",
      material: "body",
      radius: 0.22,
      halfLength: 0.63,
      transform: { position: { x: 0, y: 0.85, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }],
    contacts: [{ x: 0, z: 0 }],
    turning: { radius: 0, courses: [0] },
    slope,
    step: 0.2,
    gap: 0.15,
  };
}

describe("loadedSurfaceRoute F21", () => {
  it("routes and reads ground across the loaded rope-bridge surface rather than the unloaded parabola", () => {
    const span: number = 20;
    const sag: number = 1;
    const segments: number = 20;
    const deckLoadPerMetre: number = 100;
    const s0: number = (4 * sag) / span;
    const exactParabolicArcLength: number =
      ((span * span) / (8 * sag)) *
      (s0 * Math.sqrt(1 + s0 * s0) + logBinary64(s0 + Math.sqrt(1 + s0 * s0)));
    const segmentLength: number = exactParabolicArcLength / segments;
    const segmentLengths: readonly number[] = Array.from({ length: segments }, () => segmentLength);

    // 1. Unloaded 1 m parabola control vs settled two-walker loaded deck (100 N/m + 700 N at node 6 + 850 N at node 13).
    const unloadedNodes: IAutoMovieVector3[] = Array.from({ length: segments + 1 }, (_, i) => {
      const x: number = (span * i) / segments;
      const y: number = -(4 * sag / (span * span)) * x * (span - x);
      return { x, y, z: 0 };
    });

    const deckOnlyLoads: number[] = Array.from(
      { length: segments - 1 },
      () => deckLoadPerMetre * (span / segments),
    );
    const twoWalkerLoads: number[] = [...deckOnlyLoads];
    twoWalkerLoads[5] = twoWalkerLoads[5]! + 700; // node 6
    twoWalkerLoads[12] = twoWalkerLoads[12]! + 850; // node 13
    const loaded = solveDiscreteBridgeNodes(span, segmentLengths, twoWalkerLoads);

    // Confirm asymmetric two-walker load deflects strictly below the unloaded 1 m parabola beneath both walkers.
    const dropAtNode6: number = unloadedNodes[6]!.y - loaded.nodes[6]!.y;
    const dropAtNode13: number = unloadedNodes[13]!.y - loaded.nodes[13]!.y;
    assert.ok(dropAtNode6 > 0.005 * segmentLength, `Expected node 6 deflection > 0.5% segLen, got ${dropAtNode6}`);
    assert.ok(dropAtNode13 > 0.005 * segmentLength, `Expected node 13 deflection > 0.5% segLen, got ${dropAtNode13}`);

    const loadedDeckResult = loadedDeckGround({
      entryId: "rope-bridge",
      spaceId: "bridge/deck",
      width: 1.6,
      nodes: loaded.nodes,
      digest: digestTestContent,
    });
    assert.equal(loadedDeckResult.success, true);
    const loadedDeck = loadedDeckResult.value;
    const unloadedDeckResult = loadedDeckGround({
      entryId: "rope-bridge",
      spaceId: "bridge/deck",
      width: 1.6,
      nodes: unloadedNodes,
      digest: digestTestContent,
    });
    assert.equal(unloadedDeckResult.success, true);
    const unloadedDeck = unloadedDeckResult.value;

    // 2. Ground consumer (`environmentGround`) reads exact loaded deck heights and slopes at every bay midpoint.
    const loadedGround = environmentGround(loadedDeck.patches, new Set(["bridge/deck"]));
    const unloadedGround = environmentGround(unloadedDeck.patches, new Set(["bridge/deck"]));
    for (let i: number = 0; i < segments; ++i) {
      const a = loaded.nodes[i]!;
      const b = loaded.nodes[i + 1]!;
      const midX: number = (a.x + b.x) / 2;
      const expectedY: number = (a.y + b.y) / 2;
      const expectedSlope: number = (b.y - a.y) / (b.x - a.x);
      const hit = loadedGround({ spaceId: "bridge/deck", x: midX, z: 0 });
      assert.ok(hit !== null);
      assert.ok(Math.abs(hit.height - expectedY) <= 1e-12);
      assert.ok(hit.risePerX !== null && Math.abs(hit.risePerX - expectedSlope) <= 1e-12);
    }

    // At node 6 and node 13, loaded ground lies strictly below the unloaded parabola control.
    const g6Loaded = loadedGround({ spaceId: "bridge/deck", x: loaded.nodes[6]!.x, z: 0 })!;
    const g6Unloaded = unloadedGround({ spaceId: "bridge/deck", x: loaded.nodes[6]!.x, z: 0 })!;
    const g13Loaded = loadedGround({ spaceId: "bridge/deck", x: loaded.nodes[13]!.x, z: 0 })!;
    const g13Unloaded = unloadedGround({ spaceId: "bridge/deck", x: loaded.nodes[13]!.x, z: 0 })!;
    assert.ok(g6Unloaded.height - g6Loaded.height > 0.005 * segmentLength);
    assert.ok(g13Unloaded.height - g13Loaded.height > 0.005 * segmentLength);

    // 3. Route consumer (`planRoute`) walks across the loaded surface matching every deformed node elevation.
    const startX: number = 0.5;
    const goalX: number = 19.5;
    const loadedRoute = planRoute({
      scene: loadedDeck.shapes,
      body: makeWalker(0.5),
      from: { position: { x: startX, y: sampleSpineHeight(loaded.nodes, startX), z: 0 }, heading: 90 },
      to: { position: { x: goalX, y: sampleSpineHeight(loaded.nodes, goalX), z: 0 }, heading: 90 },
      spacing: 0.5,
      most: 256,
    });
    assert.equal(loadedRoute.success, true);
    assert.ok(loadedRoute.value.pieces.length >= 1);
    for (const piece of loadedRoute.value.pieces) {
      const expectedFromY = sampleSpineHeight(loaded.nodes, piece.from.position.x);
      const expectedToY = sampleSpineHeight(loaded.nodes, piece.to.position.x);
      assert.ok(Math.abs(piece.from.position.y - expectedFromY) <= 1e-9);
      assert.ok(Math.abs(piece.to.position.y - expectedToY) <= 1e-9);
    }

    // Route stopping directly at node 6 and node 13 sits on the loaded sag, strictly below unloaded parabola.
    const toNode6Loaded = planRoute({
      scene: loadedDeck.shapes,
      body: makeWalker(0.5),
      from: { position: { x: startX, y: sampleSpineHeight(loaded.nodes, startX), z: 0 }, heading: 90 },
      to: { position: { x: loaded.nodes[6]!.x, y: loaded.nodes[6]!.y, z: 0 }, heading: 90 },
      spacing: 0.5,
      most: 256,
    });
    const toNode6Unloaded = planRoute({
      scene: unloadedDeck.shapes,
      body: makeWalker(0.5),
      from: { position: { x: startX, y: sampleSpineHeight(unloadedNodes, startX), z: 0 }, heading: 90 },
      to: { position: { x: loaded.nodes[6]!.x, y: sampleSpineHeight(unloadedNodes, loaded.nodes[6]!.x), z: 0 }, heading: 90 },
      spacing: 0.5,
      most: 256,
    });
    assert.equal(toNode6Loaded.success, true);
    assert.equal(toNode6Unloaded.success, true);
    const yAt6Loaded = toNode6Loaded.value.pieces.at(-1)!.to.position.y;
    const yAt6Unloaded = toNode6Unloaded.value.pieces.at(-1)!.to.position.y;
    assert.ok(Math.abs(yAt6Loaded - loaded.nodes[6]!.y) <= 1e-9);
    assert.ok(yAt6Unloaded - yAt6Loaded > 0.005 * segmentLength);

    // 4. Negative control: an overhead beam centered over the point of greatest vertical sag
    // clearance clears the walker on the loaded two-walker deck, while routing on the unloaded
    // 1 m parabola collides with the beam (`limit: "room"`).
    const bodyHeight: number = 1.7; // radius 0.22 + halfLength 0.63 -> top at 0.85 + 0.85 = 1.70 m
    const beamHalfX: number = 0.04;
    const sweepHalfX: number = 0.22 + beamHalfX + 0.02;
    let bestX: number = loaded.nodes[10]!.x;
    let bestMargin: number = -Infinity;
    let bestLoadedPeak: number = 0;
    let bestUnloadedPeak: number = 0;
    for (let i: number = 2; i <= segments - 2; ++i) {
      const cx: number = loaded.nodes[i]!.x;
      const loadedPeak: number = Math.max(
        sampleSpineHeight(loaded.nodes, cx - sweepHalfX),
        sampleSpineHeight(loaded.nodes, cx),
        sampleSpineHeight(loaded.nodes, cx + sweepHalfX),
      );
      const unloadedPeak: number = Math.max(
        sampleSpineHeight(unloadedNodes, cx - sweepHalfX),
        sampleSpineHeight(unloadedNodes, cx),
        sampleSpineHeight(unloadedNodes, cx + sweepHalfX),
      );
      const margin: number = unloadedPeak - loadedPeak;
      if (margin > bestMargin) {
        bestMargin = margin;
        bestX = cx;
        bestLoadedPeak = loadedPeak;
        bestUnloadedPeak = unloadedPeak;
      }
    }
    assert.ok(bestMargin > 0.02, `Expected positive loaded clearance margin, got ${bestMargin}`);
    const beamBottomY: number = (bestLoadedPeak + bestUnloadedPeak) / 2 + bodyHeight;
    const beamHalfY: number = 0.2;
    const beamCenterY: number = beamBottomY + beamHalfY;
    const overheadBeam: IAutoMovieRoutePlan.IStanding = {
      id: "low-beam",
      entryId: "low-beam",
      partId: "beam",
      frame: {
        position: { x: bestX, y: beamCenterY, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      bounds: {
        min: { x: bestX - beamHalfX, y: beamBottomY, z: -1.5 },
        max: { x: bestX + beamHalfX, y: beamBottomY + 2 * beamHalfY, z: 1.5 },
      },
      material: null,
      anchored: true,
      geometry: {
        kind: "box",
        halfExtents: { x: beamHalfX, y: beamHalfY, z: 1.5 },
      },
    };

    const clearsLoaded = planRoute({
      scene: [...loadedDeck.shapes, overheadBeam],
      body: makeWalker(0.5),
      from: { position: { x: startX, y: sampleSpineHeight(loaded.nodes, startX), z: 0 }, heading: 90 },
      to: { position: { x: goalX, y: sampleSpineHeight(loaded.nodes, goalX), z: 0 }, heading: 90 },
      spacing: 0.5,
      most: 256,
    });
    assert.equal(clearsLoaded.success, true);

    const hitsUnloaded = planRoute({
      scene: [...unloadedDeck.shapes, overheadBeam],
      body: makeWalker(0.5),
      from: { position: { x: startX, y: sampleSpineHeight(unloadedNodes, startX), z: 0 }, heading: 90 },
      to: { position: { x: goalX, y: sampleSpineHeight(unloadedNodes, goalX), z: 0 }, heading: 90 },
      spacing: 0.5,
      most: 256,
    });
    assert.equal(hitsUnloaded.success, false);
    assert.ok(hitsUnloaded.errors.some((e) => e.limit === "room" && e.solid === "low-beam"));

    // 5. Work proof: environmentGround spatial queries over N=20 and 2N=40 loaded bays stay O(1) per query.
    for (const bayCount of [20, 40]) {
      let boundaryReads: number = 0;
      let digests: number = 0;
      const bays: IAutoMovieVector3[] = Array.from({ length: bayCount + 1 }, (_, i) => {
        const x: number = (span * i) / bayCount;
        return { x, y: -(4 * sag / (span * span)) * x * (span - x), z: 0 };
      });
      const deckResult = loadedDeckGround({
        entryId: `bridge-${bayCount}`,
        spaceId: `bridge-${bayCount}/deck`,
        width: 1.6,
        nodes: bays,
        digest: (value) => {
          ++digests;
          return digestTestContent(value);
        },
      });
      assert.equal(deckResult.success, true);
      const deck = deckResult.value;
      const watched = deck.patches.map((patch) => {
        const raw = patch.support.boundary;
        return {
          ...patch,
          support: Object.defineProperty({ ...patch.support }, "boundary", {
            enumerable: true,
            get: () => {
              ++boundaryReads;
              return raw;
            },
          }),
        };
      });
      const reader = environmentGround(watched, new Set([`bridge-${bayCount}/deck`]));
      boundaryReads = 0;
      const hit = reader({ spaceId: `bridge-${bayCount}/deck`, x: 10, z: 0 });
      assert.ok(hit !== null);
      assert.equal(boundaryReads, 0);
      // A height needs no solid. The first question for solids builds and digests each bay once.
      assert.deepEqual([digests], [0]);
      const solids = deck.shapes;
      assert.deepEqual([solids.length, digests], [bayCount, bayCount]);
      assert.equal(deck.shapes, solids);
      assert.deepEqual([digests], [bayCount]);
    }
  });

  it("retains usable bays beside indexed findings on a valid-degenerate-valid spine", () => {
    // Bay 0: valid [0..2], Bay 1: degenerate zero horizontal run at x=2, Bay 2: valid [2..4].
    const spine: readonly IAutoMovieVector3[] = [
      { x: 0, y: 0, z: 0 },
      { x: 2, y: -0.2, z: 0 },
      { x: 2, y: -0.2, z: 0 },
      { x: 4, y: 0, z: 0 },
    ];
    const partial = loadedDeckGround({
      entryId: "bridge-partial",
      spaceId: "bridge-partial/deck",
      width: 1.6,
      nodes: spine,
      digest: digestTestContent,
    });
    assert.equal(partial.success, false);
    assert.equal(partial.errors.length, 1);
    assert.equal(partial.errors[0]!.path, "$input.nodes[1]");
    assert.ok(partial.value !== null);
    assert.equal(partial.value.patches.length, 2);
    assert.equal(partial.value.shapes.length, 2);

    // Downstream ground and route consumers operate on the retained usable bays.
    const ground = environmentGround(partial.value.patches, new Set(["bridge-partial/deck"]));
    const leftHit = ground({ spaceId: "bridge-partial/deck", x: 1, z: 0 });
    const rightHit = ground({ spaceId: "bridge-partial/deck", x: 3, z: 0 });
    assert.ok(leftHit !== null && Math.abs(leftHit.height - (-0.1)) <= 1e-12);
    assert.ok(rightHit !== null && Math.abs(rightHit.height - (-0.1)) <= 1e-12);

    const route = planRoute({
      scene: partial.value.shapes,
      body: makeWalker(0.5),
      from: { position: { x: 0.4, y: -0.04, z: 0 }, heading: 90 },
      to: { position: { x: 3.6, y: -0.04, z: 0 }, heading: 90 },
      spacing: 0.4,
      most: 128,
    });
    assert.equal(route.success, true);
    assert.ok(Math.abs(route.value.pieces.at(-1)!.to.position.x - 3.6) <= 1e-6);

    // Public AutoMovieGeometryEnvironment.prepareLoadedDeck boundary preserves usable bays beside findings
    // and exposes production ground + route readers for loaded bridge spines (e.g. nodes 6 and 13).
    const pubPartial = AutoMovieGeometryEnvironment.prepareLoadedDeck({
      entryId: "bridge-partial",
      spaceId: "bridge-partial/deck",
      width: 1.6,
      nodes: spine,
    });
    assert.equal(pubPartial.success, false);
    assert.equal(pubPartial.errors[0]!.path, "$input.nodes[1]");
    assert.ok(pubPartial.value !== null);
    assert.ok(Math.abs(pubPartial.value.ground({ spaceId: "bridge-partial/deck", x: 1, z: 0 })!.height - (-0.1)) <= 1e-12);
    const pubRoute = pubPartial.value.route({
      body: makeWalker(0.5),
      from: { position: { x: 0.4, y: -0.04, z: 0 }, heading: 90 },
      to: { position: { x: 3.6, y: -0.04, z: 0 }, heading: 90 },
      spacing: 0.4,
      most: 128,
    });
    assert.equal(pubRoute.success, true);
    assert.ok(Math.abs(pubRoute.value.pieces.at(-1)!.to.position.x - 3.6) <= 1e-6);
  });
});
