import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { IHumanSurface } from "../IHumanSurface";
import { HUMAN_FINGER_FORMS } from "../limb/HUMAN_FINGER_FORMS";
import { HUMAN_TOE_FORMS } from "../limb/HUMAN_TOE_FORMS";
import { HEAD_COLS } from "./HEAD_COLS";
import { HumanSkinManifold } from "./HumanSkinManifold";
import type { IManifoldVertexSample } from "./IManifoldVertexSample";
import { buildSkinArm } from "./buildSkinArm";
import { buildSkinHead } from "./buildSkinHead";
import { buildSkinLeg } from "./buildSkinLeg";
import { hasCompleteHumanSketches } from "./hasCompleteHumanSketches";
import { measureSkinRounds } from "./measureSkinRounds";
import { packSketchRowSlab } from "./packSketchRowSlab";
import { projectCollarOntoSmoothUnion } from "./projectCollarOntoSmoothUnion";
import { resolveSketchPlaces } from "./resolveSketchPlaces";
import { reverseLoop } from "./reverseLoop";
import { sampleSketchInto } from "./sampleSketchInto";
import { sampleSketchStation } from "./sampleSketchStation";
import { skinStationCentre } from "./skinStationCentre";

const TRUNK_COLS: number = HEAD_COLS;

const TRUNK_ROWS: number = 30;

const SINGLE_PARTS = [
  "trunk",
  "head",
  "nose",
  "columella",
  "lips",
  "lipSlit",
  "mouth.sac",
] as const;

const PAIRED_PARTS = [
  "noseWing",
  "lids",
  "globe",
  "nostril",
  "ear",
  "earHollow",
  "arm",
  ...Object.keys(HUMAN_FINGER_FORMS),
  ...Object.keys(HUMAN_FINGER_FORMS).map((name) => `${name}Nail`),
  "leg",
  "foot",
  ...Object.keys(HUMAN_TOE_FORMS),
  ...Object.keys(HUMAN_TOE_FORMS).map((name) => `${name}Nail`),
] as const;

const REQUIRED_BASE_PARTS: readonly string[] = [...SINGLE_PARTS, ...PAIRED_PARTS];

/**
 * Additional HUMAN_SKIN_ASSEMBLY sub-feature sketches subsumed into the
 * nasal and ear regions of the shared manifold.
 */
const ASSEMBLY_SUBPARTS: readonly string[] = [
  "noseTip",
  "noseRim",
  "concha",
  "earCanal",
  "conchaBack",
  "helix",
  "helixGroove",
];

/** Stitch the skin directly from its section grids and bounded joining slabs. */
export function buildSharedHumanSurface(
  sketches: Readonly<Record<string, IHumanSkinSketch>>,
  deferNormals: boolean,
  phase?: (name: string) => void,
  notes: IAutoMovieConstructionDiagnostic[] = [],
): IHumanSurface | Omit<IHumanSurface, "normals"> {
  if (!hasCompleteHumanSketches(sketches, REQUIRED_BASE_PARTS)) {
    const missing = REQUIRED_BASE_PARTS.filter((name) => sketches[name] === undefined);
    throw new RangeError("Missing parts of the skin: " + missing.join(", ") + ".");
  }
  phase?.("human.buildCharts");
  const parts: string[] = [];
  const partIndex: Map<string, number> = new Map();
  const mirrorOwnerTable: number[] = [];
  const used: Set<string> = new Set();

  for (const name of SINGLE_PARTS) {
    const id: number = parts.length;
    partIndex.set(name, id);
    parts.push(name);
    mirrorOwnerTable.push(id);
    used.add(name);
  }
  for (const name of PAIRED_PARTS) {
    const leftId: number = parts.length;
    partIndex.set(name, leftId);
    parts.push(name);
    used.add(name);
    const rightName: string = `${name}.right`;
    const rightId: number = parts.length;
    partIndex.set(rightName, rightId);
    parts.push(rightName);
    mirrorOwnerTable.push(rightId, leftId);
    if (sketches[rightName] !== undefined) used.add(rightName);
  }
  const mirrorOwner = (owner: number): number => mirrorOwnerTable[owner] ?? owner;

  for (const name of ASSEMBLY_SUBPARTS) {
    if (sketches[name] !== undefined) used.add(name);
    const rightName: string = `${name}.right`;
    if (sketches[rightName] !== undefined) used.add(rightName);
  }
  for (const name of Object.keys(sketches)) {
    if (!used.has(name)) {
      notes.push({
        node: name,
        contract: "every part in the skin",
        detail: "The part was sketched, and the assembly of the skin does not name it.",
      });
    }
  }

  const builder: HumanSkinManifold = new HumanSkinManifold();
  const seamVertices: Set<number> = new Set();
  const widths = measureSkinRounds(sketches);
  const neckCollar: number[] = [];
  const shoulderCollarL: number[] = [];
  const shoulderCollarR: number[] = [];
  const hipCollarL: number[] = [];
  const hipCollarR: number[] = [];

  // 1. Build the head complex (head + ears/earHollow + 48-station lids/globes + lips/slit/mouth.sac + 3D nose/nostrils).
  const headNeckLoop: number[] = buildSkinHead(
    builder,
    sketches,
    partIndex,
    mirrorOwner,
    seamVertices,
    widths,
    neckCollar,
  );

  // 2. Build the trunk (26 x 64) from FULL outer hip/trochanter belt up to FULL neck cylinder,
  // with symmetric 40-vertex left & right shoulder/axilla holes.
  const trunkSketch: IHumanSkinSketch = sketches.trunk!;
  const legSketchL: IHumanSkinSketch = sketches.leg!;
  const trunkPlaces: readonly number[] = resolveSketchPlaces(trunkSketch);
  const trunkR: number = trunkSketch.rows.length;
  const trunkC: number = trunkSketch.rows[0]!.length;
  const trunkOwner: number = partIndex.get("trunk")!;

  const headNeckPts: AutoMovieVector3Tuple[] = headNeckLoop.map((v) => builder.getPosition(v));
  let neckY: number = 0;
  let minHeadNeckY: number = Infinity;
  for (const p of headNeckPts) {
    neckY += p[1];
    if (p[1] < minHeadNeckY) minHeadNeckY = p[1];
  }
  neckY /= headNeckPts.length;

  const crotchFloor: AutoMovieVector3Tuple = trunkSketch.start
    ? [0, trunkSketch.start[1], trunkSketch.start[2]]
    : skinStationCentre(trunkSketch, 0, false);

  // Find trunk's FULL outer hip breadth (matching leg top outer width at leg row 2) so trunkPelvisLoop
  // NEVER pinches inward into trunk's closed bottom cap (eliminates bilateral pelvis-to-thigh mannequin notch!).
  const legTopRow = legSketchL.rows[Math.min(legSketchL.rows.length - 1, 2)]!;
  let legTopMaxX: number = 0;
  for (let c: number = 0; c < legTopRow.length; ++c) {
    const p = legTopRow[c]!;
    if (p[0] > legTopMaxX) legTopMaxX = p[0];
  }
  const hipTargetMaxX: number = 0.94 * legTopMaxX;
  let rTrunkStart: number = 6;
  for (let r: number = 1; r < Math.floor(trunkR * 0.45); ++r) {
    const row = trunkSketch.rows[r]!;
    let rowMaxX: number = 0;
    for (let c: number = 0; c < row.length; ++c) {
      if (row[c]![0] > rowMaxX) rowMaxX = row[c]![0];
    }
    if (rowMaxX >= hipTargetMaxX) {
      rTrunkStart = r;
      break;
    }
  }

  // Stop trunk at FULL neck cylinder width strictly BELOW head's lowest neck ring Y (eliminates neck foldback!).
  const neckTargetY: number = Math.min(minHeadNeckY - 6, neckY - Math.max(8, Math.min(16, widths.neck * 0.4)));
  let rTrunkNeck: number = trunkR - 2;
  const rNeckSearchStart: number = Math.min(trunkR - 2, Math.ceil(rTrunkStart) + 4);
  let prevCenterY: number = skinStationCentre(trunkSketch, rNeckSearchStart - 1, false)[1];
  for (let r: number = rNeckSearchStart; r < trunkR; ++r) {
    const row = trunkSketch.rows[r]!;
    let rowMaxX: number = 0;
    let cy: number = 0;
    for (let c: number = 0; c < row.length; ++c) {
      if (row[c]![0] > rowMaxX) rowMaxX = row[c]![0];
      cy += row[c]![1];
    }
    cy /= row.length;
    if (cy >= neckTargetY) {
      const span: number = cy - prevCenterY;
      rTrunkNeck = span > 1e-6 ? (r - 1) + (neckTargetY - prevCenterY) / span : r;
      break;
    }
    prevCenterY = cy;
  }
  // Ensure trunk top ring never enters trunk's pinched top cap (where maxX drops abruptly near top of neck).
  let fullNeckMaxX: number = 0;
  const neckSampleR: number = Math.max(rNeckSearchStart, Math.min(trunkR - 2, Math.floor(rTrunkNeck) - 2));
  for (const p of trunkSketch.rows[neckSampleR]!) if (p[0] > fullNeckMaxX) fullNeckMaxX = p[0];
  while (rTrunkNeck > rNeckSearchStart + 2) {
    const rr: number = Math.min(trunkR - 1, Math.ceil(rTrunkNeck));
    let rx: number = 0;
    for (const p of trunkSketch.rows[rr]!) if (p[0] > rx) rx = p[0];
    if (rx >= 0.8 * fullNeckMaxX) break;
    rTrunkNeck -= 0.5;
  }

  // Dynamically anchor trunk shoulder hole rows `r=16` (axilla floor) and `r=24` (deltoid/acromion top)
  // directly to `armSketch`'s actual physical shoulder vertical span (invariant across all body builds & child!).
  const armSketchRef: IHumanSkinSketch = sketches.arm!;
  const armPlacesRef: readonly number[] = resolveSketchPlaces(armSketchRef);
  let rArmRef: number = Math.min(armSketchRef.rows.length - 1, 10);
  for (let r: number = 0; r < armPlacesRef.length; ++r) {
    if (armPlacesRef[r]! >= 0.96) {
      rArmRef = r;
      break;
    }
  }
  let armMinY: number = Infinity;
  let armMaxY: number = -Infinity;
  for (const p of armSketchRef.rows[rArmRef]!) {
    if (p[1] < armMinY) armMinY = p[1];
    if (p[1] > armMaxY) armMaxY = p[1];
  }
  const findTrunkRowAtY = (targetY: number, minR: number, maxR: number): number => {
    let prevY: number = skinStationCentre(trunkSketch, Math.floor(minR), false)[1];
    for (let r: number = Math.floor(minR) + 1; r <= Math.ceil(maxR) && r < trunkR; ++r) {
      const cy: number = skinStationCentre(trunkSketch, r, false)[1];
      if (cy >= targetY) {
        const span: number = cy - prevY;
        const rf: number = span > 1e-6 ? (r - 1) + (targetY - prevY) / span : r;
        return Math.max(minR, Math.min(maxR, rf));
      }
      prevY = cy;
    }
    return maxR;
  };
  let axillaPlace: number = 1.18;
  // The axillary fold ends where the inner arm clears the flank. Advance
  // only if the usual upper-arm section still lies inside the chest.
  for (let r: number = rArmRef; r + 1 < armPlacesRef.length && armPlacesRef[r]! < 2; ++r) {
    const place: number = armPlacesRef[r]!;
    if (place < 1.18) continue;
    let low: number = Infinity;
    let inner: number = Infinity;
    for (const p of armSketchRef.rows[r]!) {
      if (p[1] < low) low = p[1];
      if (p[0] < inner) inner = p[0];
    }
    const row: number = Math.round(findTrunkRowAtY(low, rTrunkStart, rTrunkNeck));
    let flank: number = 0;
    for (const p of trunkSketch.rows[row]!) flank = Math.max(flank, p[0]);
    if (inner > flank + widths.shoulder / 6) break;
    axillaPlace = armPlacesRef[r + 1]!;
    armMinY = Math.min(armMinY, low);
  }
  const rTrunkAxilla: number = findTrunkRowAtY(
    armMinY - widths.shoulder,
    rTrunkStart + 4,
    rTrunkNeck - 6,
  );
  const rTrunkAcromion: number = findTrunkRowAtY(
    armMaxY + widths.shoulder,
    rTrunkAxilla + 2,
    rTrunkNeck - 2,
  );
  const trunkRowMap: Float64Array = new Float64Array(TRUNK_ROWS);
  const trunkAnchors: readonly (readonly [number, number])[] = [
    [0, rTrunkStart],
    [16, rTrunkAxilla],
    [24, rTrunkAcromion],
    [TRUNK_ROWS - 1, rTrunkNeck],
  ];
  for (let s: number = 0; s < trunkAnchors.length - 1; ++s) {
    const [g0, v0] = trunkAnchors[s]!;
    const [g1, v1] = trunkAnchors[s + 1]!;
    const span: number = Math.max(1, g1 - g0);
    for (let g: number = g0; g <= g1; ++g) {
      trunkRowMap[g] = v0 + ((g - g0) / span) * (v1 - v0);
    }
  }

  const ptBuf: Float64Array = new Float64Array(3);
  const { grid: trunkGrid, bottomLoop: trunkPelvisLoop, topLoop: trunkNeckLoop, holeLoops: trunkHoles } =
    builder.buildCylinderGrid(
      TRUNK_ROWS,
      TRUNK_COLS,
      [
        // 8-row x 12-col dynamically anchored shoulder holes (perimeter = 40 === ARM_COLS),
        // centered 1 col posteriorly (c0=9..21 / 43..55) so anterior rim stays cleanly off the lateral breast!
        { id: "shoulder.left", r0: 16, r1: 24, c0: 9, c1: 21 },
        { id: "shoulder.right", r0: 16, r1: 24, c0: 43, c1: 55 },
      ],
      (r, c): IManifoldVertexSample => {
        const rf: number = trunkRowMap[r]!;
        const share: number = c / TRUNK_COLS;
        const colF: number = share * trunkC;
        sampleSketchInto(trunkSketch, rf, colF, false, ptBuf, 0);
        let x: number = ptBuf[0]!;
        let y: number = ptBuf[1]!;
        let z: number = ptBuf[2]!;
        if (r === TRUNK_ROWS - 1) {
          const headPt: AutoMovieVector3Tuple = headNeckPts[c]!;
          // Smoothly guide trunk's top ring horizontally toward head's aligned neck column while keeping y strictly below headPt[1]!
          x = x + 0.45 * (headPt[0] - x);
          y = Math.min(headPt[1] - 3.5, 0.65 * y + 0.35 * headPt[1]);
          z = z + 0.45 * (headPt[2] - z);
        } else if (r === TRUNK_ROWS - 2) {
          const headPt: AutoMovieVector3Tuple = headNeckPts[c]!;
          x = x + 0.18 * (headPt[0] - x);
          z = z + 0.18 * (headPt[2] - z);
        }
        return {
          pos: [x, y, z],
          owner: trunkOwner,
          station: sampleSketchStation(trunkPlaces, rf, false),
          share,
        };
      },
    );
  for (let r: number = 0; r < TRUNK_ROWS; ++r) {
    for (let c: number = 0; c <= TRUNK_COLS / 2; ++c) {
      const mc: number = (TRUNK_COLS - c) % TRUNK_COLS;
      const a: number = trunkGrid[r * TRUNK_COLS + c]!;
      const b: number = trunkGrid[r * TRUNK_COLS + mc]!;
      if (a >= 0 && b >= 0) {
        builder.pairMirror(a, b);
        if (r >= TRUNK_ROWS - 4) {
          neckCollar.push(a);
          if (r >= TRUNK_ROWS - 2) {
            seamVertices.add(a);
            seamVertices.add(b);
          }
        }
        if (r <= 3) {
          hipCollarL.push(a);
          if (b !== a) hipCollarR.push(b);
          if (r <= 1) {
            seamVertices.add(a);
            seamVertices.add(b);
          }
        }
        // Include 1-ring trunk halo around shoulder hole in shoulder smooth-union collar!
        if (
          ((r === 15 || r === 25) && c >= 8 && c <= 22) ||
          ((c === 8 || c === 22) && r >= 15 && r <= 25)
        ) {
          shoulderCollarL.push(a);
          if (b !== a) shoulderCollarR.push(b);
          seamVertices.add(a);
          seamVertices.add(b);
        }
      }
    }
  }

  const weldedHeadNeck: number[] = reverseLoop(headNeckLoop);
  builder.stitchLoops(trunkNeckLoop, weldedHeadNeck);
  builder.recordBoundary("neck", headNeckLoop);
  builder.recordBoundary("shoulder", trunkHoles.get("shoulder.left")!);
  builder.recordBoundary("shoulder.right", trunkHoles.get("shoulder.left")!.map((v) => builder.getMirror(v)));
  for (const v of trunkNeckLoop) seamVertices.add(v);
  for (const v of weldedHeadNeck) seamVertices.add(v);

  // 3. Stitch Left & Right Arms + Hands + 5 Fingers + 5 Nails into shoulder holes.
  const symmetricArms: boolean =
    sketches["arm.right"] === undefined &&
    Object.keys(HUMAN_FINGER_FORMS).every(
      (f) => sketches[`${f}.right`] === undefined && sketches[`${f}Nail.right`] === undefined,
    );
  {
    const vStart: number = builder.vertexCount;
    const tStart: number = builder.triangleCount;
    buildSkinArm(
      builder,
      "left",
      trunkHoles.get("shoulder.left")!,
      sketches,
      partIndex,
      seamVertices,
      widths,
      axillaPlace,
      shoulderCollarL,
    );
    if (symmetricArms) {
      for (const v of trunkHoles.get("shoulder.left")!)
        builder.setPositionXYZ(builder.getMirror(v), -builder.getX(v), builder.getY(v), builder.getZ(v));
      builder.mirrorRegion(vStart, tStart, mirrorOwner);
    } else {
      const rightStart: number = builder.vertexCount;
      buildSkinArm(
        builder,
        "right",
        builder.beginRightRegion(trunkHoles.get("shoulder.left")!),
        sketches,
        partIndex,
        seamVertices,
        widths,
        axillaPlace,
        shoulderCollarR,
      );
      builder.endRightRegion();
      if (sketches["arm.right"] === undefined) {
        // A distal edit leaves the proximal rows in the same order.
        for (const v of shoulderCollarL)
          if (v >= vStart) builder.pairMirror(v, v + rightStart - vStart);
      }
    }
  }

  // 4. Split trunk bottom pelvis loop into left & right 40-vertex hip loops via an 8-edge anatomical
  // midline perineal curve smoothly arc-length-interpolated along `trunkSketch`'s lower midline.
  const frontColTrunk: number = trunkC / 2;
  const backColTrunk: number = 0;
  // Build dense midline polyline from front pelvis -> crotch floor -> back pelvis, then sample at equal arc lengths.
  const midPolyY: number[] = [];
  const midPolyZ: number[] = [];
  const samplesPerHalf: number = 12;
  for (let i: number = 0; i <= samplesPerHalf; ++i) {
    const rf: number = rTrunkStart * (1 - i / samplesPerHalf);
    sampleSketchInto(trunkSketch, rf, frontColTrunk, false, ptBuf, 0);
    midPolyY.push(ptBuf[1]!);
    midPolyZ.push(ptBuf[2]!);
  }
  midPolyY.push(crotchFloor[1]);
  midPolyZ.push(crotchFloor[2]);
  for (let i: number = 0; i <= samplesPerHalf; ++i) {
    const rf: number = rTrunkStart * (i / samplesPerHalf);
    sampleSketchInto(trunkSketch, rf, backColTrunk, false, ptBuf, 0);
    midPolyY.push(ptBuf[1]!);
    midPolyZ.push(ptBuf[2]!);
  }
  const cumArc: number[] = [0];
  for (let i: number = 1; i < midPolyY.length; ++i) {
    cumArc.push(
      cumArc[i - 1]! + AutoMovieGeometryMath.hypot(midPolyY[i]! - midPolyY[i - 1]!, midPolyZ[i]! - midPolyZ[i - 1]!),
    );
  }
  const totalMidArc: number = cumArc[cumArc.length - 1]!;
  const perinealBridge: number[] = [];
  for (let step: number = 1; step < 8; ++step) {
    const target: number = (step / 8) * totalMidArc;
    let seg: number = 0;
    while (seg + 1 < cumArc.length - 1 && cumArc[seg + 1]! < target) ++seg;
    const span: number = cumArc[seg + 1]! - cumArc[seg]!;
    const frac: number = span > 1e-9 ? (target - cumArc[seg]!) / span : 0;
    const py: number = midPolyY[seg]! + frac * (midPolyY[seg + 1]! - midPolyY[seg]!);
    const pz: number = midPolyZ[seg]! + frac * (midPolyZ[seg + 1]! - midPolyZ[seg]!);
    const pv: number = builder.addVertexXYZ(0, py, pz, trunkOwner, trunkPlaces[0] ?? 0, 0);
    builder.pairMirror(pv, pv);
    perinealBridge.push(pv);
  }

  const leftHipLoop: number[] = [];
  for (let c: number = 0; c <= 32; ++c) leftHipLoop.push(trunkPelvisLoop[c]!);
  for (const v of perinealBridge) leftHipLoop.push(v);
  builder.recordPath("floor", [trunkPelvisLoop[TRUNK_COLS / 2]!, ...perinealBridge, trunkPelvisLoop[0]!]);
  builder.recordBoundary("hip", leftHipLoop);
  builder.recordBoundary("hip.right", leftHipLoop.map((v) => builder.getMirror(v)));

  for (const v of perinealBridge) {
    seamVertices.add(v);
    hipCollarL.push(v);
  }

  const thighStartL: number = hipCollarL.length;
  const thighStartR: number = hipCollarR.length;
  const symmetricLegs: boolean =
    sketches["leg.right"] === undefined &&
    sketches["foot.right"] === undefined &&
    Object.keys(HUMAN_TOE_FORMS).every(
      (t) => sketches[`${t}.right`] === undefined && sketches[`${t}Nail.right`] === undefined,
    );
  {
    const vStart: number = builder.vertexCount;
    const tStart: number = builder.triangleCount;
    buildSkinLeg(
      builder,
      "left",
      leftHipLoop,
      sketches,
      partIndex,
      seamVertices,
      widths,
      hipCollarL,
    );
    if (symmetricLegs) {
      builder.mirrorRegion(vStart, tStart, mirrorOwner);
    } else {
      const rightStart: number = builder.vertexCount;
      buildSkinLeg(
        builder,
        "right",
        builder.beginRightRegion(leftHipLoop),
        sketches,
        partIndex,
        seamVertices,
        widths,
        hipCollarR,
      );
      builder.endRightRegion();
      if (sketches["leg.right"] === undefined) {
        // A distal edit leaves the proximal rows in the same order.
        for (const v of hipCollarL)
          if (v >= vStart) builder.pairMirror(v, v + rightStart - vStart);
      }
    }
  }

  for (const v of [...seamVertices]) {
    const mv: number = builder.getMirror(v);
    if (mv >= 0) seamVertices.add(mv);
  }
  builder.smoothVertices(seamVertices, 2, 0.3);

  // The arm and leg already have a continuous bridge. Only apply the
  // rounding depth of the cubic minimum at a shared zero (width / 6).
  // Projecting farther can move the bridge onto the opposing inner thigh
  // or onto the buried shoulder cap.
  const shoulderDepth: number = widths.shoulder / 6;
  const hipDepth: number = widths.hip / 6;
  const sameShoulders: boolean = sketches["arm.right"] === undefined;
  const sameHips: boolean = sketches["leg.right"] === undefined;
  const projectedSeams: Set<number> = new Set();
  for (const list of [neckCollar, shoulderCollarL, shoulderCollarR, hipCollarL, hipCollarR]) {
    for (const v of list) {
      projectedSeams.add(v);
      const mv: number = builder.getMirror(v);
      if (mv >= 0) projectedSeams.add(mv);
    }
  }
  const workingNormals = builder.computeWorkingNormals(projectedSeams);
  {
    const headSketch: IHumanSkinSketch = sketches.head!;
    const trunkNeckSlab = packSketchRowSlab(
      trunkSketch,
      Math.max(0, Math.floor(rTrunkNeck) - 14),
      trunkR - 1,
      false,
      trunkOwner,
    );
    const headNeckSlab = packSketchRowSlab(
      headSketch,
      0,
      Math.min(headSketch.rows.length - 1, 20),
      false,
      partIndex.get("head")!,
    );
    projectCollarOntoSmoothUnion(
      builder,
      neckCollar,
      workingNormals,
      trunkNeckSlab,
      headNeckSlab,
      widths.neck,
      widths.neck / 6,
      true,
    );
  }
  // Always project shoulder & hip collars (even when a distal override disables symmetry,
  // so a toe/finger edit can never alter the hip or shoulder!).
  {
    const armSketchL: IHumanSkinSketch = sketches.arm!;
    const shR0: number = Math.max(0, Math.floor(rTrunkAxilla) - 6);
    const shR1: number = Math.min(trunkR - 1, Math.ceil(rTrunkAcromion) + 6);
    const trunkShoulderSlab = packSketchRowSlab(trunkSketch, shR0, shR1, false, trunkOwner);
    const armShoulderSlabL = packSketchRowSlab(
      armSketchL,
      0,
      Math.min(armSketchL.rows.length - 1, 28),
      false,
      partIndex.get("arm")!,
    );
    projectCollarOntoSmoothUnion(
      builder,
      shoulderCollarL,
      workingNormals,
      trunkShoulderSlab,
      armShoulderSlabL,
      widths.shoulder,
      shoulderDepth,
      sameShoulders,
    );
    if (!sameShoulders) {
      const armSketchR: IHumanSkinSketch = sketches["arm.right"] ?? armSketchL;
      const armShoulderSlabR = packSketchRowSlab(
        armSketchR,
        0,
        Math.min(armSketchR.rows.length - 1, 28),
        true,
        partIndex.get("arm.right")!,
      );
      projectCollarOntoSmoothUnion(
        builder,
        shoulderCollarR,
        workingNormals,
        trunkShoulderSlab,
        armShoulderSlabR,
        widths.shoulder,
        shoulderDepth,
        false,
        undefined,
        0,
        false,
        true,
      );
    }
  }
  {
    const legSketchR: IHumanSkinSketch = sketches["leg.right"] ?? legSketchL;
    const trunkPelvisSlab = packSketchRowSlab(
      trunkSketch,
      0,
      Math.min(trunkR - 1, Math.ceil(rTrunkStart) + 14),
      false,
      trunkOwner,
    );
    const legLeftHipSlab = packSketchRowSlab(
      legSketchL,
      0,
      Math.min(legSketchL.rows.length - 1, 20),
      false,
      partIndex.get("leg")!,
    );
    const legRightHipSlab = packSketchRowSlab(
      legSketchR,
      0,
      Math.min(legSketchR.rows.length - 1, 20),
      true,
      partIndex.get("leg.right")!,
    );
    // Exact HUMAN_SKIN_ASSEMBLY order: union(hip, trunk, pair(leg, groin)) -> blendBCFirst = true!
    projectCollarOntoSmoothUnion(
      builder,
      hipCollarL,
      workingNormals,
      trunkPelvisSlab,
      legLeftHipSlab,
      widths.hip,
      hipDepth,
      sameHips,
      legRightHipSlab,
      widths.groin,
      true,
    );
    if (!sameHips) {
      projectCollarOntoSmoothUnion(
        builder,
        hipCollarR,
        workingNormals,
        trunkPelvisSlab,
        legRightHipSlab,
        widths.hip,
        hipDepth,
        false,
        legLeftHipSlab,
        widths.groin,
        true,
        true,
      );
    }
  }

  // The pelvis and thigh caps both turn inward before their intersection.
  // Carry the exposed flank between the full-width rings, leaving the
  // medial saddle and the front and back of the joint on their own lofts.
  // Four trunk rings and the first four appended thigh rings span seven
  // edges. The central eight columns carry full weight, fading over eight
  // more columns on each side of that arc.
  const lateralColumn: number = TRUNK_COLS / 4;
  for (const right of [false, true]) {
    const collar: number[] = right && !symmetricLegs ? hipCollarR : hipCollarL;
    const start: number = right && !symmetricLegs ? thighStartR : thighStartL;
    for (let c: number = lateralColumn - 11; c < lateralColumn + 12; ++c) {
      const u: number = Math.min(1, (12 - Math.abs(c - lateralColumn)) / 8);
      const weight: number = u * u * (3 - 2 * u);
      const column: number = right ? TRUNK_COLS - c : c;
      const at = (i: number): number => {
        if (i < 4) return trunkGrid[(3 - i) * TRUNK_COLS + column]!;
        const v: number = collar[start + (i - 4) * leftHipLoop.length + c]!;
        return right && symmetricLegs ? builder.getMirror(v) : v;
      };
      const a: number = at(0);
      const b: number = at(7);
      if (builder.getY(a) <= builder.getY(b)) continue;
      for (let i: number = 1; i < 7; ++i) {
        const v: number = at(i);
        const t: number = i / 7;
        const x: number = builder.getX(v);
        const y: number = builder.getY(v);
        const z: number = builder.getZ(v);
        builder.setPositionXYZ(
          v,
          x + weight * (builder.getX(a) + t * (builder.getX(b) - builder.getX(a)) - x),
          y + weight * (builder.getY(a) + t * (builder.getY(b) - builder.getY(a)) - y),
          z + weight * (builder.getZ(a) + t * (builder.getZ(b) - builder.getZ(a)) - z),
        );
      }
    }
  }

  // Final light smoothing pass on projected join collars to eliminate any residual micro-ripples.
  builder.smoothVertices(projectedSeams, 2, 0.25);

  const allSymmetric: boolean =
    symmetricArms &&
    symmetricLegs &&
    sketches["noseWing.right"] === undefined &&
    sketches["lids.right"] === undefined &&
    sketches["globe.right"] === undefined &&
    sketches["nostril.right"] === undefined &&
    sketches["ear.right"] === undefined &&
    sketches["earHollow.right"] === undefined;

  phase?.("human.finalize");
  return builder.finalize(parts, notes.slice(), deferNormals, allSymmetric);
}
