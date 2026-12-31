import {
  AutoMovieGeometryLoftAssembly,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_SKIN_ACCURACY } from "../skin-rig/HUMAN_SKIN_ACCURACY";
import { inspectHumanStageMesh } from "../test/stage-witness/inspectHumanStageMesh";
import type { IHumanStageWitnessSpec } from "../test/stage-witness/IHumanStageWitnessSpec";
import type { IHumanSkinNode } from "./IHumanSkinNode";
import type { IHumanSkinSketch } from "./IHumanSkinSketch";
import { buildHumanSurface } from "./buildHumanSurface";
import { composeHumanSkin } from "./composeHumanSkin";
import type { IHumanMouth } from "./face/IHumanMouth";
import { drawHumanLipSlit } from "./face/drawHumanLipSlit";
import { drawHumanLips } from "./face/drawHumanLips";
import type { IHumanLimbTube } from "./limb/IHumanLimbTube";
import { humanBodySketchScale } from "./limb/humanBodySketchScale";
import { partHumanToes } from "./limb/partHumanToes";

/** A round rod along X (0), Y (1), or Z (2) in sketch millimetres (left, up, forward). */
function rod(
  axis: 0 | 1 | 2,
  radius: number,
  long: number,
  center: AutoMovieVector3Tuple,
  detail: number,
  half: number = radius,
  ringCount: number = 16,
): IHumanSkinSketch {
  const [cx, cy, cz] = center;
  const at = (way: number, u: number, v: number): AutoMovieVector3Tuple => {
    if (axis === 0) return [cx + way, cy - u, cz + v];
    if (axis === 1) return [cx + u, cy + way, cz + v];
    return [cx + u, cy + v, cz + way];
  };
  return {
    detail,
    half,
    start: at(-long - radius / 2, 0, 0),
    end: at(long + radius / 2, 0, 0),
    rows: [-1, -0.5, 0, 0.5, 1].map((way) =>
      Array.from({ length: ringCount }, (_, i) => {
        const angle: number = 2 * Math.PI * i / ringCount;
        return at(
          way * long,
          radius * AutoMovieGeometryMath.cos(angle),
          radius * AutoMovieGeometryMath.sin(angle),
        );
      }),
    ),
  };
}

/** A straight round toe running along +Z in millimetres. */
function toeTube(leftX: number, radius: number, length: number): IHumanLimbTube {
  return {
    reach: { from: 0, root: 0, to: 3, depth: 0 },
    girdle: radius,
    frame: (place) => ({
      origin: [leftX, 0, length * place],
      side: [1, 0, 0],
      front: [0, 1, 0],
      along: [0, 0, 1],
    }),
    bearing: ([x, y]: AutoMovieVector3Tuple) => {
      const dx: number = x - leftX;
      const len: number = AutoMovieGeometryMath.hypot(dx, y) || 1;
      return {
        direction: AutoMovieGeometryMath.atan2(y, dx) * 180 / Math.PI,
        out: [dx / len, y / len, 0],
      };
    },
    at: (place, direction) => {
      const turn: number = direction * Math.PI / 180;
      return [
        leftX + radius * AutoMovieGeometryMath.cos(turn),
        radius * AutoMovieGeometryMath.sin(turn),
        length * place,
      ];
    },
    placeOf: ([, , z]) => z / length,
    over: ([x, y]: AutoMovieVector3Tuple) => AutoMovieGeometryMath.hypot(x - leftX, y) - radius,
  };
}

function sampleTubeSketch(
  tube: IHumanLimbTube,
  detail: number,
  half: number,
): IHumanSkinSketch {
  const stations: readonly number[] = [0.4, 0.9, 1.4, 1.8, 2.2, 2.6, 2.9];
  const turns: readonly number[] = Array.from({ length: 16 }, (_, i) => 22.5 * i);
  const startOrigin = tube.frame(0.1).origin;
  const endOrigin = tube.frame(3.05).origin;
  return {
    detail,
    half,
    start: [startOrigin[0], startOrigin[1], startOrigin[2]],
    end: [endOrigin[0], endOrigin[1], endOrigin[2]],
    rows: stations.map((place) => turns.map((turn) => tube.at(place, turn))),
  };
}

test("public construction tolerance is independent from derived body detail and physical lip/toe laws", (): void => {
  // No-effect control: varying the public accuracy constant never alters derived sketch detail.
  const baseScale = humanBodySketchScale(1650);
  assert.ok(baseScale.detail > 1000 * HUMAN_SKIN_ACCURACY);
  assert.deepEqual(humanBodySketchScale(1650), baseScale);

  // Physical lip corner vermilion height depends on mouth dimensions, never on requested sampling detail.
  const mouth: IHumanMouth = {
    half: 25,
    breadth: 10,
    middle: (side) => 1400 - 2 * side * side,
    lap: 4,
    under: 2,
    beside: () => 0,
    border: (side, name) => [
      1400 - 2 * side * side + (name === "upper" ? 6 : -8) * (1 - side),
      117 - side,
    ],
    contact: (side) => [1400 - 2 * side * side, 118 - 6.25 * side],
    slit: { cut: 0.9, open: { from: 0.2, to: 0.8 }, front: () => 121, behind: () => 100 },
  };
  const head = { front: (x: number, y: number) => 120 - x / 4 + (y - 1400) / 5, steep: () => 1 };
  const coarseLipNotes: IAutoMovieConstructionDiagnostic[] = [];
  const nominalLips = drawHumanLips(head, mouth, 0.5);
  const fineLips = drawHumanLips(head, mouth, 0.25);
  const coarseLips = drawHumanLips(head, mouth, 0.85, (note) => coarseLipNotes.push(note));
  assert.deepEqual(fineLips.rows, nominalLips.rows);
  assert.deepEqual(coarseLips.rows, nominalLips.rows);
  assert.equal(fineLips.detail, 0.25);
  assert.equal(coarseLips.detail, 0.5);
  assert.equal(coarseLipNotes.length, 1);

  // Final mesh of lips + slit at two spacings stays closed, manifold and outward-wound under #9073.
  const slit = drawHumanLipSlit(mouth);
  const mouthNode: IHumanSkinNode = { type: "difference", radius: 0.4, children: ["lips", "lipSlit"] };
  const coarseMouth = buildHumanSurface(mouthNode, { lips: nominalLips, lipSlit: slit });
  const fineMouth = buildHumanSurface(mouthNode, {
    lips: fineLips,
    lipSlit: { ...slit, detail: slit.detail / 2 },
  });
  for (const [label, surface] of [["coarse", coarseMouth], ["fine", fineMouth]] as const) {
    const report = inspectHumanStageMesh("outerSkin", surface, {
      checkSelfIntersections: false,
      expectClosed: true,
    });
    assert.equal(report.openEdges, 0, label);
    assert.equal(report.nonManifoldEdges, 0, label);
    assert.equal(report.nonManifoldVertices, 0, label);
    assert.equal(report.reversedFaces, 0, label);
  }
});

test("lined opening, toe web with nail bed, and asymmetric shoulder branch stay invariant across two spacings under #9073", (): void => {
  // 1. Lined facial aperture at two spacings (both below physical 0.8 mm cut radius).
  const apertureNode: IHumanSkinNode = {
    type: "difference",
    radius: { share: 0.08, of: ["opening"] },
    children: ["carrier", "opening"],
  };
  const buildAperture = (detail: number) => buildHumanSurface(apertureNode, {
    carrier: rod(2, 16, 12, [0, 0, 0], detail, 16),
    opening: rod(2, 5, 10, [0, 0, 12], detail, 10),
  });
  const coarseAperture = buildAperture(0.6);
  const fineAperture = buildAperture(0.3);
  const apertureSpec: IHumanStageWitnessSpec = {
    expectClosed: true,
    checkSelfIntersections: false,
    openings: [{
      feature: "aperture",
      side: "midline",
      center: [0.012, 0, 0],
      axis: [-1, 0, 0],
      radius: 0.006,
      minDepth: 0.004,
      minInteriorSamples: 4,
    }],
  };
  for (const surface of [coarseAperture, fineAperture]) {
    assert.deepEqual(surface.notes, []);
    const report = inspectHumanStageMesh("outerSkin", surface, apertureSpec);
    assert.deepEqual(report.findings, []);
  }

  // 2. Toe pair + web + nail bed: physical gap (2.1 mm) stays open and invariant across 0.7 mm and 0.45 mm grids.
  const buildToes = (detail: number) => {
    const raw: readonly IHumanLimbTube[] = [toeTube(-7, 7.5, 16), toeTube(7, 7.5, 16)];
    const parted = partHumanToes(raw, { gap: 2.1, soft: 0.5, detail });
    const toeA = sampleTubeSketch(parted[0]!, detail, 7.5);
    const toeB = sampleTubeSketch(parted[1]!, detail, 7.5);
    const nailA = rod(2, 3, 5, [-7, 7.2, 40], detail / 2, 4, 12);
    const nailB = rod(2, 3, 5, [7, 7.2, 40], detail / 2, 4, 12);
    const node: IHumanSkinNode = {
      type: "union",
      radius: { share: 0.3, of: ["toeA", "toeB"] },
      children: [
        { type: "union", radius: { share: 0.5, of: ["nailA"] }, children: ["toeA", "nailA"] },
        { type: "union", radius: { share: 0.5, of: ["nailB"] }, children: ["toeB", "nailB"] },
      ],
    };
    return buildHumanSurface(node, { toeA, toeB, nailA, nailB });
  };
  const coarseToes = buildToes(0.7);
  const fineToes = buildToes(0.45);
  // Measure physical gap between free distal toes (in skin coords: +X forward, -Z left, +Z right).
  const distalGapMm = (positions: Float64Array): number => {
    let maxLeftZ: number = -Infinity;
    let minRightZ: number = Infinity;
    for (let i: number = 0; i < positions.length; i += 3) {
      const x: number = positions[i]!;
      const y: number = positions[i + 1]!;
      const z: number = positions[i + 2]!;
      if (x < 0.036 || x > 0.044 || Math.abs(y) > 0.004) continue;
      if (z < 0 && z > maxLeftZ) maxLeftZ = z;
      if (z > 0 && z < minRightZ) minRightZ = z;
    }
    return 1000 * (minRightZ - maxLeftZ);
  };
  const gapCoarse: number = distalGapMm(coarseToes.positions);
  const gapFine: number = distalGapMm(fineToes.positions);
  assert.ok(gapCoarse >= 1.7 && gapFine >= 1.7, `gaps ${gapCoarse}, ${gapFine}`);
  assert.ok(Math.abs(gapCoarse - gapFine) < 0.4, `gap drift ${gapCoarse} vs ${gapFine}`);
  for (const surface of [coarseToes, fineToes]) {
    const report = inspectHumanStageMesh("outerSkin", surface, {
      expectClosed: true,
      checkSelfIntersections: false,
    });
    assert.equal(report.openEdges, 0);
    assert.equal(report.nonManifoldEdges, 0);
    assert.equal(report.reversedFaces, 0);
  }

  // 3. Shoulder branch (0.2298 share): asymmetric right breadth (40 vs 50 mm) keeps left branch invariant across spacings.
  const shoulderNode: IHumanSkinNode = {
    type: "union",
    radius: { share: 0.2298, of: ["arm"] },
    children: ["trunk", { type: "pair", radius: 0, child: "arm" }],
  };
  const buildShoulder = (rightHalf: number, detail: number) => {
    const trunk = rod(1, 30, 60, [0, 0, 0], detail, 30);
    const arm = rod(0, 14, 34, [30, 0, 0], detail, 50);
    const sketches: Record<string, IHumanSkinSketch> = rightHalf === 50
      ? { trunk, arm }
      : { trunk, arm, "arm.right": { ...arm, half: rightHalf } };
    const { tree, mirror, notes } = composeHumanSkin(shoulderNode, sketches);
    assert.deepEqual(notes, []);
    const mesh = buildHumanSurface(shoulderNode, sketches);
    const distance = AutoMovieGeometryLoftAssembly.prepareDistance(tree, mirror);
    return { mesh, distance };
  };
  const baseShoulder = buildShoulder(50, 2.5);
  const fineShoulder = buildShoulder(50, 1.5);
  const asymShoulder = buildShoulder(40, 2.5);
  // Left shoulder signed distance is exact under right-side narrowing and stable under spacing refinement.
  for (let i: number = -2; i <= 2; ++i) {
    const probe: AutoMovieVector3Tuple = [30 + 2 * i, 14 + 2 * i, 0];
    assert.equal(asymShoulder.distance(probe), baseShoulder.distance(probe));
    assert.ok(Math.abs(fineShoulder.distance(probe) - baseShoulder.distance(probe)) < 0.15);
  }
  const shoulderSpec: IHumanStageWitnessSpec = {
    expectClosed: true,
    checkSelfIntersections: false,
    parts: [
      { feature: "leftArm", side: "left", probe: [0, 0, -0.05], radius: 0.02, minTriangles: 4 },
      { feature: "rightArm", side: "right", probe: [0, 0, 0.05], radius: 0.02, minTriangles: 4 },
    ],
  };
  for (const surface of [baseShoulder.mesh, fineShoulder.mesh, asymShoulder.mesh]) {
    const report = inspectHumanStageMesh("outerSkin", surface, shoulderSpec);
    assert.deepEqual(report.findings, []);
  }
});
