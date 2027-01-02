import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_LID_RING } from "../../eye-rig/HUMAN_LID_RING";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HUMAN_LIP_STATIONS } from "../face/HUMAN_LIP_STATIONS";
import { HEAD_COLS } from "./HEAD_COLS";
import type { HumanSkinManifold } from "./HumanSkinManifold";
import type { IHeadWindow } from "./IHeadWindow";
import type { IHumanJoinWidths } from "./IHumanJoinWidths";
import type { IManifoldVertexSample } from "./IManifoldVertexSample";
import type { IPackedSketchSolid } from "./IPackedSketchSolid";
import type { IQuadGridHole } from "./IQuadGridHole";
import { alignSkinRing } from "./alignSkinRing";
import { buildMonotonicMap } from "./buildMonotonicMap";
import { createSolidDistanceHit } from "./createSolidDistanceHit";
import { evalPackedSolidSD } from "./evalPackedSolidSD";
import { findFeatureOnHead } from "./findFeatureOnHead";
import { findRowByPlace } from "./findRowByPlace";
import { packClosedSketchSolid } from "./packClosedSketchSolid";
import { resolveSketchPlaces } from "./resolveSketchPlaces";
import { sampleSketchInto } from "./sampleSketchInto";
import { sampleSketchStation } from "./sampleSketchStation";
import { skinStationCentre } from "./skinStationCentre";
import { smoothUnionSD } from "./smoothUnionSD";

const HEAD_ROWS: number = 48;

/** Find the left-half window of a feature, or the whole head where none lies inside. */
function featureBox(
  headSketch: IHumanSkinSketch,
  feature: IHumanSkinSketch,
  padMm: number,
): IHeadWindow {
  const found: IHeadWindow | undefined = findFeatureOnHead(headSketch, feature, padMm);
  if (found !== undefined) return found;
  return {
    rMin: 0,
    rMax: headSketch.rows.length - 1,
    cMin: 0,
    cMax: Math.floor(headSketch.rows[0]!.length / 2),
  };
}

/**
 * Evaluate true 3D smooth-union outer envelope of `head` + `nose` + `columella` + `noseWing`
 * using the exact declared `HUMAN_SKIN_ASSEMBLY` blend radii (`widths.nose`, `widths.columella`,
 * `widths.noseWing`), marching along the true 3D outward surface normal (not a 2D Z height field).
 */
function projectNasalVertex3D(
  bx: number,
  by: number,
  bz: number,
  hnx: number,
  hny: number,
  hnz: number,
  noseSolid: IPackedSketchSolid,
  colSolid: IPackedSketchSolid,
  wingLSolid: IPackedSketchSolid,
  wingRSolid: IPackedSketchSolid,
  widths: IHumanJoinWidths,
  headOwner: number,
  headStation: number,
  headShare: number,
  hitBuf: ReturnType<typeof createSolidDistanceHit>,
  out: { x: number; y: number; z: number; owner: number; station: number; share: number },
): void {
  const kNose: number = widths.nose;
  const kCol: number = widths.columella;
  const kWing: number = widths.noseWing;
  const maxReach: number = 42;

  // Quick AABB check against combined nasal bounding box before iterative 3D projection.
  const pad: number = Math.max(kNose, kCol, kWing) + 4;
  const nx0: number = Math.min(noseSolid.x0, colSolid.x0, wingLSolid.x0, wingRSolid.x0) - pad;
  const nx1: number = Math.max(noseSolid.x1, colSolid.x1, wingLSolid.x1, wingRSolid.x1) + pad;
  const ny0: number = Math.min(noseSolid.y0, colSolid.y0, wingLSolid.y0, wingRSolid.y0) - pad;
  const ny1: number = Math.max(noseSolid.y1, colSolid.y1, wingLSolid.y1, wingRSolid.y1) + pad;
  if (bx < nx0 || bx > nx1 || by < ny0 || by > ny1) {
    out.x = bx;
    out.y = by;
    out.z = bz;
    out.owner = headOwner;
    out.station = headStation;
    out.share = headShare;
    return;
  }

  let qx: number = bx;
  let qy: number = by;
  let qz: number = bz;
  let winOwner: number = headOwner;
  let winStation: number = headStation;
  let winShare: number = headShare;

  // 5 damped 3D Newton/sphere-tracing steps along the true 3D surface normal onto F(q) = 0.
  let reach: number = maxReach;
  for (let iter: number = 0; iter < 5; ++iter) {
    const dHead: number = (qx - bx) * hnx + (qy - by) * hny + (qz - bz) * hnz;

    let dNose: number = reach + 1;
    let nnx: number = hnx;
    let nny: number = hny;
    let nnz: number = hnz;
    let nSt: number = 0;
    let nSh: number = 0;
    if (evalPackedSolidSD(noseSolid, qx, qy, qz, reach, hitBuf)) {
      dNose = hitBuf.sd;
      nnx = hitBuf.nx;
      nny = hitBuf.ny;
      nnz = hitBuf.nz;
      nSt = hitBuf.station;
      nSh = hitBuf.share;
    }

    let dCol: number = reach + 1;
    let cnx: number = hnx;
    let cny: number = hny;
    let cnz: number = hnz;
    let cSt: number = 0;
    let cSh: number = 0;
    if (evalPackedSolidSD(colSolid, qx, qy, qz, reach, hitBuf)) {
      dCol = hitBuf.sd;
      cnx = hitBuf.nx;
      cny = hitBuf.ny;
      cnz = hitBuf.nz;
      cSt = hitBuf.station;
      cSh = hitBuf.share;
    }

    const activeWing: IPackedSketchSolid = qx >= 0 ? wingLSolid : wingRSolid;
    let dWing: number = reach + 1;
    let wnx: number = hnx;
    let wny: number = hny;
    let wnz: number = hnz;
    let wSt: number = 0;
    let wSh: number = 0;
    if (evalPackedSolidSD(activeWing, qx, qy, qz, reach, hitBuf)) {
      dWing = hitBuf.sd;
      wnx = hitBuf.nx;
      wny = hitBuf.ny;
      wnz = hitBuf.nz;
      wSt = hitBuf.station;
      wSh = hitBuf.share;
    }

    // Exact nested smooth-union hierarchy matching HUMAN_SKIN_ASSEMBLY:
    // union(kWing, union(kCol, union(kNose, head, nose), columella), noseWing)
    const u1: number = smoothUnionSD(dHead, dNose, kNose);
    const u2: number = smoothUnionSD(u1, dCol, kCol);
    const fVal: number = smoothUnionSD(u2, dWing, kWing);

    // Choose dominant outward 3D gradient (blended smoothly with head normal so quad grid stays injective).
    let gx: number = hnx;
    let gy: number = hny;
    let gz: number = hnz;
    let bestSd: number = dHead;
    winOwner = headOwner;
    winStation = headStation;
    winShare = headShare;
    if (dNose < bestSd + 0.35 * kNose) {
      bestSd = dNose;
      winOwner = noseSolid.owner;
      winStation = nSt;
      winShare = nSh;
      gx = 0.72 * hnx + 0.28 * nnx;
      gy = 0.72 * hny + 0.28 * nny;
      gz = 0.72 * hnz + 0.28 * nnz;
    }
    if (dCol < bestSd + 0.25 * kCol && dCol < dHead + 0.35 * kCol) {
      bestSd = dCol;
      winOwner = colSolid.owner;
      winStation = cSt;
      winShare = cSh;
      gx = 0.68 * hnx + 0.32 * cnx;
      gy = 0.68 * hny + 0.32 * cny;
      gz = 0.68 * hnz + 0.32 * cnz;
    }
    if (dWing < bestSd + 0.25 * kWing && dWing < dHead + 0.35 * kWing) {
      bestSd = dWing;
      winOwner = activeWing.owner;
      winStation = wSt;
      winShare = wSh;
      gx = 0.62 * hnx + 0.38 * wnx;
      gy = 0.62 * hny + 0.38 * wny;
      gz = 0.62 * hnz + 0.38 * wnz;
    }

    if (Math.abs(fVal) <= 0.03) break;
    reach = Math.max(6, Math.min(maxReach, Math.abs(fVal) + 6));
    // The centre of a symmetric nasal section has no lateral tangent.
    if (bx === 0) gx = 0;
    const gLen: number = AutoMovieGeometryMath.hypot(gx, gy, gz) || 1;
    // Only project outward (fVal < 0 -> move along +g) or gently back toward zero if overshot.
    const step: number = Math.max(-6, Math.min(10, -fVal * 0.92));
    qx += (gx / gLen) * step;
    qy += (gy / gLen) * step;
    qz += (gz / gLen) * step;

    // Never sink behind the base head surface!
    const afterHead: number = (qx - bx) * hnx + (qy - by) * hny + (qz - bz) * hnz;
    if (afterHead < 0) {
      qx -= afterHead * hnx;
      qy -= afterHead * hny;
      qz -= afterHead * hnz;
      if (iter > 0) break;
    }
  }

  // Clamp subtle lateral drift along face tangent so neighboring nasal quads never cross over each other.
  const dispX: number = qx - bx;
  const dispY: number = qy - by;
  const dispZ: number = qz - bz;
  const normalProj: number = dispX * hnx + dispY * hny + dispZ * hnz;
  const tanX: number = dispX - normalProj * hnx;
  const tanY: number = dispY - normalProj * hny;
  const tanZ: number = dispZ - normalProj * hnz;
  const tanLen: number = AutoMovieGeometryMath.hypot(tanX, tanY, tanZ);
  if (tanLen > 3.5) {
    const sc: number = 3.5 / tanLen;
    qx = bx + normalProj * hnx + tanX * sc;
    qy = by + normalProj * hny + tanY * sc;
    qz = bz + normalProj * hnz + tanZ * sc;
  }

  // Keep the original face chart between the wings. Allow half of the
  // transverse slide toward the union so the bridge cannot double back.
  out.x = bx + 0.5 * (qx - bx);
  out.y = by + 0.5 * (qy - by);
  out.z = qz;
  out.owner = normalProj > 0.15 ? winOwner : headOwner;
  out.station = normalProj > 0.15 ? winStation : headStation;
  out.share = normalProj > 0.15 ? winShare : headShare;
}

/**
 * Join the ears, lids, eye pockets and mouth lining to the head grid.
 * Project the nose and stitch the nostril walls. Return the neck loop.
 */
export function buildSkinHead(
  builder: HumanSkinManifold,
  sketches: Readonly<Record<string, IHumanSkinSketch>>,
  partIndex: ReadonlyMap<string, number>,
  mirrorOwner: (owner: number) => number,
  seamVertices: Set<number>,
  widths: IHumanJoinWidths,
  neckCollarVertices?: number[],
): number[] {
  const headSketch: IHumanSkinSketch = sketches.head!;
  const headPlaces: readonly number[] = resolveSketchPlaces(headSketch);
  const headRCount: number = headSketch.rows.length;
  const headCCount: number = headSketch.rows[0]!.length;
  const headOwner: number = partIndex.get("head")!;

  const noseSolid: IPackedSketchSolid = packClosedSketchSolid(
    sketches.nose!,
    false,
    partIndex.get("nose")!,
  );
  const colSolid: IPackedSketchSolid = packClosedSketchSolid(
    sketches.columella!,
    false,
    partIndex.get("columella")!,
  );
  const wingLSolid: IPackedSketchSolid = packClosedSketchSolid(
    sketches.noseWing!,
    false,
    partIndex.get("noseWing")!,
  );
  // Right-side `.right` sketches are authored in left space (`composeHumanSkin.ts`), so ALWAYS reflect `wingRSolid`!
  const symmetricWings: boolean = sketches["noseWing.right"] === undefined;
  const wingRSolid: IPackedSketchSolid = packClosedSketchSolid(
    sketches["noseWing.right"] ?? sketches.noseWing!,
    true,
    partIndex.get("noseWing.right")!,
  );

  // Each margin includes the full set of contact stations and shares its two
  // ends with the other margin. The side of the opening spans four rows.
  const mouthSide: number = 4;
  const mouthSpan: number = HUMAN_LIP_STATIONS.length - mouthSide / 2;
  const mouthLeft: number = HEAD_COLS / 2 - mouthSpan;
  const holes: readonly IQuadGridHole[] = [
    { id: "ear.left", r0: 19, r1: 33, c0: 5, c1: 9 },
    { id: "ear.right", r0: 19, r1: 33, c0: 55, c1: 59 },
    { id: "eye.left", r0: 29, r1: 37, c0: 11, c1: 27 },
    { id: "eye.right", r0: 29, r1: 37, c0: 37, c1: 53 },
    { id: "mouth", r0: 17, r1: 17 + mouthSide, c0: mouthLeft, c1: HEAD_COLS - mouthLeft },
    { id: "nostril.left", r0: 24, r1: 27, c0: 28, c1: 31 },
    { id: "nostril.right", r0: 24, r1: 27, c0: 33, c1: 36 },
  ];

  // Dynamically anchor head grid rows and columns to the exact 3D physical positions of
  // neck, lips, nostrils, eyes (globe/lids), ears, and crown on `headSketch`.
  const lipBox = featureBox(headSketch, sketches.lips!, 1.0);
  const nosBox = featureBox(headSketch, sketches.nostril!, 1.0);
  const eyeBox = featureBox(headSketch, sketches.globe!, 2.5);
  const lidBox = featureBox(headSketch, sketches.lids!, 1.0);
  const earBox = featureBox(headSketch, sketches.ear!, 1.5);
  const halfHC: number = headCCount / 2;

  // Start head cleanly at place ~0.95 (upper neck base, strictly above trunk's full-width neck top)!
  const rHeadNeck: number = Math.min(
    Math.max(1, lipBox.rMin - 4),
    Math.max(1, findRowByPlace(headPlaces, 0.95)),
  );
  const lipR0: number = Math.max(rHeadNeck + 3, lipBox.rMin);
  const lipR1: number = Math.max(lipR0 + 1.5, lipBox.rMax);
  // Inset the opening from the cutter's full lower and upper bounds.
  // Keep space for skin along both margins so the medial and
  // lateral skin rails still sample the columella and wing.
  const nosR0: number = Math.max(lipR1 + 0.6, Math.min(nosBox.rMin + 2, nosBox.rMax - 2));
  const nosR1: number = Math.max(nosR0 + 0.8, nosBox.rMax - 1);
  const eyeR0: number = Math.max(nosR1 + 0.6, Math.min(eyeBox.rMin, lidBox.rMin + 1));
  const eyeR1: number = Math.min(
    headRCount - 5,
    Math.max(eyeR0 + 2.0, Math.max(eyeBox.rMax, lidBox.rMax - 1)),
  );
  const crownMid: number = eyeR1 + 0.52 * (headRCount - 1 - eyeR1);
  const crown4: number = Math.max(crownMid + 0.5, headRCount - 4);
  const crown3: number = Math.max(crown4 + 0.3, headRCount - 3);
  const crown2: number = Math.max(crown3 + 0.3, headRCount - 2);
  const headRowMap: Float64Array = buildMonotonicMap(HEAD_ROWS, [
    [0, rHeadNeck],
    [17, lipR0],
    [21, lipR1],
    [24, nosR0],
    [27, nosR1],
    [29, eyeR0],
    [37, eyeR1],
    [41, crownMid],
    [44, crown4],
    [45, crown3],
    [46, crown2],
    [HEAD_ROWS - 1, headRCount - 1],
  ]);

  const earC0: number = Math.max(1, earBox.cMin - 0.5);
  const earC1: number = Math.max(earC0 + 1.0, earBox.cMax + 0.5);
  const templeSpan: number = Math.max(1, lipBox.cMin - earC1);
  const earRowMap: Float64Array = buildMonotonicMap(HEAD_ROWS, [
    [0, rHeadNeck],
    [19, earBox.rMin],
    [33, earBox.rMax],
    [HEAD_ROWS - 1, headRCount - 1],
  ]);
  const eyeC0: number = Math.max(earC1 + 1.2, Math.min(eyeBox.cMin - 1.0, lidBox.cMin + 0.4));
  const eyeC1: number = Math.min(
    halfHC - 3.2,
    Math.max(eyeC0 + 2.5, Math.max(eyeBox.cMax + 0.8, lidBox.cMax - 1.2)),
  );
  const nosC0: number = Math.max(eyeC1 + 0.5, nosBox.cMin);
  // Center the last column on the medial wall of the nostril, leaving
  // the intervening half interval for the septum.
  const nosC1: number = Math.min(halfHC - 0.4, Math.max(nosC0 + 0.8, nosBox.cMax + 0.5));
  const leftColMap: Float64Array = buildMonotonicMap(HEAD_COLS / 2 + 1, [
    [0, 0],
    [5, earC0],
    [9, earC1],
    [11, eyeC0],
    [27, eyeC1],
    [28, nosC0],
    [31, nosC1],
    [32, halfHC],
  ]);
  // The eye and mouth have different lateral extents. Leave a complete
  // cheek interval outside the most lateral point of the lip skirt.
  const mouthCols: Float64Array = buildMonotonicMap(HEAD_COLS / 2 + 1, [
    [0, 0],
    [5, earC0],
    [9, earC1],
    [mouthLeft, lipBox.cMin - 1],
    [HEAD_COLS / 2, halfHC],
  ]);
  const headColMap: Float64Array = new Float64Array(HEAD_COLS);
  for (let c: number = 0; c <= HEAD_COLS / 2; ++c) {
    headColMap[c] = leftColMap[c]!;
    if (c > 0 && c < HEAD_COLS / 2) {
      headColMap[HEAD_COLS - c] = headCCount - leftColMap[c]!;
    }
  }

  // Build exact azimuth-matched column map for head's lower neck row (`rHeadNeck`) so `c = 0..32`
  // sweeps uniformly from back (`-Z`) through left (`+X`) to front (`+Z`), aligning 1-to-1 with trunk's neck!
  const neckCenter: AutoMovieVector3Tuple = skinStationCentre(headSketch, rHeadNeck, false);
  const halfCols: number = HEAD_COLS / 2;
  const hNeckAngles: Float64Array = new Float64Array(Math.floor(halfHC) + 1);
  const tmpNeckPt: Float64Array = new Float64Array(3);
  for (let hc: number = 0; hc <= Math.floor(halfHC); ++hc) {
    sampleSketchInto(headSketch, rHeadNeck, hc, false, tmpNeckPt, 0);
    let ang: number = AutoMovieGeometryMath.atan2(Math.max(0, tmpNeckPt[0]!), -(tmpNeckPt[2]! - neckCenter[2]));
    if (hc === 0) ang = 0;
    else if (hc === Math.floor(halfHC)) ang = Math.PI;
    else if (ang < hNeckAngles[hc - 1]!) ang = hNeckAngles[hc - 1]!;
    hNeckAngles[hc] = ang;
  }
  const neckColMap: Float64Array = new Float64Array(HEAD_COLS);
  neckColMap[0] = 0;
  neckColMap[halfCols] = halfHC;
  for (let c: number = 1; c < halfCols; ++c) {
    const targetAng: number = (c / halfCols) * Math.PI;
    let bestCol: number = (c / halfCols) * halfHC;
    for (let hc: number = 0; hc < hNeckAngles.length - 1; ++hc) {
      const a0: number = hNeckAngles[hc]!;
      const a1: number = hNeckAngles[hc + 1]!;
      if (targetAng >= a0 && targetAng <= a1 && a1 > a0 + 1e-6) {
        bestCol = hc + (targetAng - a0) / (a1 - a0);
        break;
      }
    }
    neckColMap[c] = bestCol;
    neckColMap[HEAD_COLS - c] = headCCount - bestCol;
  }

  const ptBuf: Float64Array = new Float64Array(3);
  const dR0: Float64Array = new Float64Array(3);
  const dR1: Float64Array = new Float64Array(3);
  const dC0: Float64Array = new Float64Array(3);
  const dC1: Float64Array = new Float64Array(3);
  const hitBuf = createSolidDistanceHit();
  const noseOut = { x: 0, y: 0, z: 0, owner: headOwner, station: 0, share: 0 };

  const { grid: headGrid, bottomLoop, topLoop, holeLoops } = builder.buildCylinderGrid(
    HEAD_ROWS,
    HEAD_COLS,
    holes,
    (r, c): IManifoldVertexSample => {
      // Smoothly transition column parameterization from azimuth-aligned `neckColMap[c]` at neck row r=0
      // to landmark-anchored `headColMap[c]` by r=10 so head neck matches trunk angle-for-angle with zero twist!
      const colBlend: number = r >= 10 ? 1 : (r / 10) * (r / 10) * (3 - 2 * (r / 10));
      // Change grids from the jaw to the lower lip and back by the upper nostril rim.
      const mouthWeight: number = Math.max(0, Math.min(1, (r - 10) / 7, (27 - r) / 6));
      const mouthCol: number = c <= HEAD_COLS / 2 ? mouthCols[c]! : headCCount - mouthCols[HEAD_COLS - c]!;
      // Fade the lip grid across the cheek. Keep both nasal rails at their
      // original columns so a mouth edit cannot move the columella.
      const lateral: number = Math.min(c, HEAD_COLS - c);
      const cheek: number = Math.max(0, Math.min(1, (28 - lateral) / (28 - mouthLeft)));
      const faceCol: number = headColMap[c]! + mouthWeight * cheek * (mouthCol - headColMap[c]!);
      const colF: number = neckColMap[c]! + colBlend * (faceCol - neckColMap[c]!);
      // Align the side of the skull to the auricle's lower and upper
      // attachments. Fade in sketch coordinates after changing azimuth.
      // Fading by grid index twists the temple when the cheek narrows.
      const bearing: number = Math.min(colF, headCCount - colF);
      const side: number = Math.max(0, Math.min(1, (lipBox.cMin - bearing) / templeSpan));
      const temple: number = Math.max(0, Math.min(1, (eyeC0 - bearing) / (eyeC0 - earC1)));
      const cheekToOrbit: number = Math.max(0, Math.min(1, (r - 20) / 4));
      const earWeight: number = side + cheekToOrbit * (temple - side);
      const rowF: number = headRowMap[r]! + earWeight * (earRowMap[r]! - headRowMap[r]!);
      const share: number = colF / headCCount;
      sampleSketchInto(headSketch, rowF, colF, false, ptBuf, 0);
      let px: number = ptBuf[0]!;
      let py: number = ptBuf[1]!;
      let pz: number = ptBuf[2]!;
      let owner: number = headOwner;
      let station: number = sampleSketchStation(headPlaces, rowF, false);
      let outShare: number = share;

      // True 3D smooth-union nasal projection (replaces blurry 2D Z height field).
      if (r >= 22 && r <= 37 && c >= 25 && c <= 39) {
        const epsR: number = 0.25;
        const epsC: number = 0.25;
        sampleSketchInto(headSketch, Math.max(0, rowF - epsR), colF, false, dR0, 0);
        sampleSketchInto(headSketch, Math.min(headRCount - 1, rowF + epsR), colF, false, dR1, 0);
        sampleSketchInto(headSketch, rowF, colF - epsC, false, dC0, 0);
        sampleSketchInto(headSketch, rowF, colF + epsC, false, dC1, 0);
        const trx: number = dR1[0]! - dR0[0]!;
        const tryy: number = dR1[1]! - dR0[1]!;
        const trz: number = dR1[2]! - dR0[2]!;
        const tcx: number = dC1[0]! - dC0[0]!;
        const tcy: number = dC1[1]! - dC0[1]!;
        const tcz: number = dC1[2]! - dC0[2]!;
        // Outward face normal points roughly along +Z (front) and outward in X.
        let hnx: number = tryy * tcz - trz * tcy;
        let hny: number = trz * tcx - trx * tcz;
        let hnz: number = trx * tcy - tryy * tcx;
        if (hnz < 0) {
          hnx = -hnx;
          hny = -hny;
          hnz = -hnz;
        }
        const hLen: number = AutoMovieGeometryMath.hypot(hnx, hny, hnz) || 1;
        hnx /= hLen;
        hny /= hLen;
        hnz /= hLen;

        // Enforce exact sagittal mirror symmetry on midline & left/right nasal vertices when symmetric.
        const evalLeft: boolean = symmetricWings && c > HEAD_COLS / 2;
        const midline: boolean = c === HEAD_COLS / 2;
        const qx0: number = midline ? 0 : evalLeft ? -px : px;
        const qnx0: number = midline ? 0 : evalLeft ? -hnx : hnx;
        projectNasalVertex3D(
          qx0,
          py,
          pz,
          qnx0,
          hny,
          hnz,
          noseSolid,
          colSolid,
          wingLSolid,
          wingRSolid,
          widths,
          headOwner,
          station,
          outShare,
          hitBuf,
          noseOut,
        );
        px = evalLeft ? -noseOut.x : noseOut.x;
        py = noseOut.y;
        pz = noseOut.z;
        owner = evalLeft ? mirrorOwner(noseOut.owner) : noseOut.owner;
        station = noseOut.station;
        outShare = noseOut.share;
      }

      return { pos: [px, py, pz], owner, station, share: outShare };
    },
  );
  // Register exact sagittal mirror pairs across the 64-column head grid.
  for (let r: number = 0; r < HEAD_ROWS; ++r) {
    for (let c: number = 0; c <= HEAD_COLS / 2; ++c) {
      const mc: number = (HEAD_COLS - c) % HEAD_COLS;
      const a: number = headGrid[r * HEAD_COLS + c]!;
      const b: number = headGrid[r * HEAD_COLS + mc]!;
      if (a >= 0 && b >= 0) {
        builder.pairMirror(a, b);
        if (neckCollarVertices !== undefined && r <= 3) {
          neckCollarVertices.push(a);
        }
        // Smooth only the outer cheek-to-nose boundary (never the crisp nasal ridge/tip!).
        if (
          r >= 22 &&
          r <= 37 &&
          c >= 25 &&
          c <= 32 &&
          !(r >= 25 && r <= 34 && c >= 29 && c <= 32)
        ) {
          seamVertices.add(a);
          seamVertices.add(b);
        }
        // Smooth the 1-ring halo outside the eye and mouth openings so head skin flows flush into lids/lips!
        const nearEyeHalo: boolean =
          (r === 28 || r === 38) && c >= 10 && c <= 28 ||
          (c === 10 || c === 28) && r >= 28 && r <= 38;
        const nearMouthHalo: boolean =
          (r === 16 || r === 22) && c >= mouthLeft - 1 && c <= HEAD_COLS / 2 ||
          c === mouthLeft - 1 && r >= 16 && r <= 22;
        // The posterior neck turns under the jaw before the cheek grid
        // takes over. Include that transition in the existing seam pass.
        const nearJaw: boolean = r >= 2 && r <= 7 && c < mouthLeft;
        if (nearEyeHalo || nearMouthHalo || nearJaw) {
          seamVertices.add(a);
          seamVertices.add(b);
        }
      }
    }
  }

  const crownPos: AutoMovieVector3Tuple = headSketch.end
    ? [headSketch.end[0], headSketch.end[1], headSketch.end[2]]
    : skinStationCentre(headSketch, headRCount - 1, false);
  const crownApex: number = builder.addVertex({
    pos: crownPos,
    owner: headOwner,
    station: headPlaces[headPlaces.length - 1] ?? headRCount - 1,
    share: 0,
  });
  builder.pairMirror(crownApex, crownApex);
  builder.capLoop(topLoop, crownApex);

  // 1. Stitch Left & Right Eyes (48-station lids with true supratarsal crease c=5 + globe pocket).
  const symmetricEyes: boolean =
    sketches["lids.right"] === undefined && sketches["globe.right"] === undefined;
  const eyeSides: readonly ("left" | "right")[] = symmetricEyes ? ["left"] : ["left", "right"];
  for (const side of eyeSides) {
    const vStart: number = builder.vertexCount;
    const tStart: number = builder.triangleCount;
    const isRight: boolean = side === "right";
    const lidsSketch: IHumanSkinSketch =
      (isRight ? sketches["lids.right"] : undefined) ?? sketches.lids!;
    const globeSketch: IHumanSkinSketch =
      (isRight ? sketches["globe.right"] : undefined) ?? sketches.globe!;
    // Every `.right` sketch is authored in left space, so reflect unconditionally when `isRight`!
    const mirrorX: boolean = isRight;
    const mirrorGlobe: boolean = isRight;
    const lidsOwner: number = partIndex.get(isRight ? "lids.right" : "lids")!;
    const globeOwner: number = partIndex.get(isRight ? "globe.right" : "globe")!;

    const leftLoop: number[] = holeLoops.get("eye.left")!;
    const holeLoop: number[] = isRight ? builder.beginRightRegion(leftLoop) : leftLoop;
    const m: number = holeLoop.length; // 48 === HUMAN_LID_RING.stations
    const lidsR: number = lidsSketch.rows.length;
    const lidsC: number = lidsSketch.rows[0]!.length;

    // Compute exact cumulative mean-section-length chart phase around the closed 20-point cycle
    // (matching `sampleLoftCharts.ts`: col 0 = 0.000, col 2 rounded front edge ~= 0.035 = HUMAN_LID_RING.front!).
    const lidColPhase: Float64Array = new Float64Array(lidsC);
    {
      const stepLens: Float64Array = new Float64Array(lidsC);
      let totalCycleLen: number = 0;
      for (let c: number = 0; c < lidsC; ++c) {
        const cn: number = (c + 1) % lidsC;
        let sumD: number = 0;
        for (let r: number = 0; r < lidsR; ++r) {
          const p0 = lidsSketch.rows[r]![c]!;
          const p1 = lidsSketch.rows[r]![cn]!;
          sumD += AutoMovieGeometryMath.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
        }
        stepLens[c] = sumD / lidsR;
        totalCycleLen += stepLens[c]!;
      }
      let acc: number = 0;
      for (let c: number = 0; c < lidsC; ++c) {
        lidColPhase[c] = totalCycleLen > 1e-9 ? acc / totalCycleLen : c / lidsC;
        acc += stepLens[c]!;
      }
    }

    // Columns of drawHumanLids: 0=back, 1=mid-margin, 2=rounded front margin, 3=skin[0](0.045),
    // 4=skin[1](0.115), 5=skin[2](CLOSE=0.188 CREASE!), 6=skin[3](0.235 upper fold wall),
    // 7..11=preseptal/orbital skin, 12=skin[9](0.88 head-shared rim), 13=skin[10](1.0 outer edge).
    const outerCol: number = Math.min(lidsC - 1, 12);
    const holePts: AutoMovieVector3Tuple[] = holeLoop.map((v) => builder.getPosition(v));
    const outerRing: Float64Array = new Float64Array(lidsR * 3);
    for (let r: number = 0; r < lidsR; ++r) {
      sampleSketchInto(lidsSketch, r, outerCol, mirrorX, outerRing, r * 3);
    }
    let bestShift: number = 0;
    let bestDir: number = 1;
    let bestScore: number = Infinity;
    for (const dir of [1, -1] as const) {
      for (let shift: number = 0; shift < lidsR; ++shift) {
        let score: number = 0;
        for (let k: number = 0; k < m; k += 2) {
          let rf: number = (shift + dir * ((k * lidsR) / m)) % lidsR;
          if (rf < 0) rf += lidsR;
          const ro: number = (Math.round(rf) % lidsR) * 3;
          const hp = holePts[k]!;
          const dx: number = outerRing[ro]! - hp[0];
          const dy: number = outerRing[ro + 1]! - hp[1];
          const dz: number = outerRing[ro + 2]! - hp[2];
          score += dx * dx + dy * dy + dz * dz;
        }
        if (score < bestScore) {
          bestScore = score;
          bestShift = shift;
          bestDir = dir;
        }
      }
    }

    // Seat orbital hole rim flush with lids outer shared skirt (c=13), using declared widths.lids blend.
    const skirtCol: number = Math.min(lidsC - 1, 13);
    for (let k: number = 0; k < m; ++k) {
      let stationF: number = (bestShift + bestDir * ((k * lidsR) / m)) % lidsR;
      if (stationF < 0) stationF += lidsR;
      sampleSketchInto(lidsSketch, stationF, skirtCol, mirrorX, ptBuf, 0);
      const hp = holePts[k]!;
      const bx: number = hp[0] + 0.55 * (ptBuf[0]! - hp[0]);
      const by: number = hp[1] + 0.55 * (ptBuf[1]! - hp[1]);
      const bz: number = hp[2] + (ptBuf[2]! > hp[2] ? 0.9 : 0.55) * (ptBuf[2]! - hp[2]);
      builder.setPositionXYZ(holeLoop[k]!, bx, by, bz);
      holePts[k] = [bx, by, bz];
      const mv: number = builder.getMirror(holeLoop[k]!);
      if (symmetricEyes && mv >= 0) builder.setPositionXYZ(mv, -bx, by, bz);
      seamVertices.add(holeLoop[k]!);
    }

    // Keep the exterior cheek apron (rows 27..28 below the orbit) and the medial bridge
    // column (col 28 / 36 between the eye rim and nasal sidewall) strictly monotonic so
    // seating the orbital rim never folds adjacent head rows over each other.
    const setHeadAndMirror = (v: number, x: number, y: number, z: number): void => {
      builder.setPositionXYZ(v, x, y, z);
      if (symmetricEyes) {
        const mv: number = builder.getMirror(v);
        if (mv >= 0) builder.setPositionXYZ(mv, -x, y, z);
      }
    };
    const eyeCStart: number = isRight ? 37 : 11;
    const eyeCEnd: number = isRight ? 53 : 27;
    for (let c: number = eyeCStart; c <= eyeCEnd; ++c) {
      const v26: number = headGrid[26 * HEAD_COLS + c]!;
      const v27: number = headGrid[27 * HEAD_COLS + c]!;
      const v28: number = headGrid[28 * HEAD_COLS + c]!;
      const v29: number = headGrid[29 * HEAD_COLS + c]!;
      if (v26 < 0 || v27 < 0 || v28 < 0 || v29 < 0) continue;
      const p26: AutoMovieVector3Tuple = builder.getPosition(v26);
      const p29: AutoMovieVector3Tuple = builder.getPosition(v29);
      setHeadAndMirror(
        v27,
        p26[0] + (p29[0] - p26[0]) / 3,
        p26[1] + (p29[1] - p26[1]) / 3,
        p26[2] + (p29[2] - p26[2]) / 3,
      );
      setHeadAndMirror(
        v28,
        p26[0] + (2 * (p29[0] - p26[0])) / 3,
        p26[1] + (2 * (p29[1] - p26[1])) / 3,
        p26[2] + (2 * (p29[2] - p26[2])) / 3,
      );
    }
    const rimCol: number = isRight ? 37 : 27;
    const bridgeCol: number = isRight ? 36 : 28;
    const noseCol: number = isRight ? 35 : 29;
    for (let r: number = 29; r <= 37; ++r) {
      const vRim: number = headGrid[r * HEAD_COLS + rimCol]!;
      const vMid: number = headGrid[r * HEAD_COLS + bridgeCol]!;
      const vNose: number = headGrid[r * HEAD_COLS + noseCol]!;
      if (vRim < 0 || vMid < 0 || vNose < 0) continue;
      const pRim: AutoMovieVector3Tuple = builder.getPosition(vRim);
      const pNose: AutoMovieVector3Tuple = builder.getPosition(vNose);
      setHeadAndMirror(
        vMid,
        0.5 * (pRim[0] + pNose[0]),
        0.5 * (pRim[1] + pNose[1]),
        0.5 * (pRim[2] + pNose[2]),
      );
    }

    // Preserve EVERY exposed anatomical eyelid column (12..0 with zero skipped columns!):
    // outer skirt (12..7) -> upper fold wall (6) -> supratarsal crease sulcus (5) -> pretarsal (4,3) -> front margin (2) -> back margin (0)!
    const lidSteps: readonly number[] = [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0];
    const lidSuffix: string = isRight ? ".right" : "";
    let prevLoop: number[] = holeLoop;
    for (let s: number = 0; s < lidSteps.length; ++s) {
      const colF: number = Math.min(lidsC - 1, lidSteps[s]!);
      const colPhase: number = lidColPhase[colF] ?? colF / lidsC;
      const nextLoop: number[] = new Array<number>(m);
      for (let k: number = 0; k < m; ++k) {
        let stationF: number = (bestShift + bestDir * ((k * lidsR) / m)) % lidsR;
        if (stationF < 0) stationF += lidsR;
        sampleSketchInto(lidsSketch, stationF, colF, mirrorX, ptBuf, 0);
        let x: number = ptBuf[0]!;
        let y: number = ptBuf[1]!;
        let z: number = ptBuf[2]!;
        if (s === 0) {
          const hp = holePts[k]!;
          // Narrow blend governed by declared widths.lids (~1 mm on reference adult).
          const wRim: number = Math.min(0.85, Math.max(0.65, 1 - 0.15 * widths.lids));
          x = hp[0] + wRim * (x - hp[0]);
          y = hp[1] + wRim * (y - hp[1]);
          z = hp[2] + wRim * (z - hp[2]);
        }
        // Emit exact 0..48 station AND cumulative arc-length phase (~0.035 at col 2) aligned with HUMAN_LID_RING!
        const outStation: number = (stationF / lidsR) * HUMAN_LID_RING.stations;
        nextLoop[k] = builder.addVertexXYZ(x, y, z, lidsOwner, outStation, colPhase);
        if (s === 0) seamVertices.add(nextLoop[k]!);
      }
      builder.stitchLoops(prevLoop, nextLoop);
      if (colF === 12) builder.recordBoundary(`lid.skirt${lidSuffix}`, nextLoop);
      else if (colF === 5) builder.recordBoundary(`lid.crease${lidSuffix}`, nextLoop);
      else if (colF === 2) builder.recordBoundary(`lid.front${lidSuffix}`, nextLoop);
      else if (colF === 0) builder.recordBoundary(`lid.back${lidSuffix}`, nextLoop);
      prevLoop = nextLoop;
    }

    // The margin meets different latitudes of the pocket at the corners
    // and above and below the cornea. Continue each meridian from its own
    // latitude to the equator instead of inserting a full anterior ring.
    const eqRow: number = 2;
    // The temporal side is wider. Its ring centroid is not the eye joint.
    const back: AutoMovieVector3Tuple = globeSketch.start!;
    const gcx: number = mirrorGlobe ? -back[0] : back[0];
    const gcy: number = back[1];
    const gcz: number = globeSketch.rows[eqRow]![0]![2];
    const marginPts: AutoMovieVector3Tuple[] = prevLoop.map((v) => builder.getPosition(v));
    const globeCols: Float64Array = alignSkinRing(globeSketch, eqRow, marginPts, mirrorGlobe);
    // The rear rings are 30 degrees apart. Their chords cut through the
    // tear film on a 12 mm globe. Bisect each arc, including the polar
    // cap, and lift its midpoint by the inverse cosine of 15 degrees.
    const midpointScale: number = Math.sqrt(6) - Math.sqrt(2);
    // Match the six intervals of the rear hemisphere. A coarser front
    // strip cuts through the edge of the corneal dome between its rings.
    const frontRows: number = 6;
    for (let i: number = 1; i <= frontRows + 2 * eqRow + 1; ++i) {
      const rear: number = Math.max(0, i - frontRows);
      const row: number = eqRow - rear / 2;
      const nextLoop: number[] = new Array<number>(m);
      for (let k: number = 0; k < m; ++k) {
        const col: number = globeCols[k]!;
        sampleSketchInto(globeSketch, row, col, mirrorGlobe, ptBuf, 0);
        let x: number = ptBuf[0]!;
        let y: number = ptBuf[1]!;
        let z: number = ptBuf[2]!;
        if (i < frontRows) {
          const [mx, my, mz] = marginPts[k]!;
          const t: number = i / frontRows;
          const dx: number = mx + t * (x - mx) - gcx;
          const dy: number = my + t * (y - my) - gcy;
          const dz: number = mz + t * (z - mz) - gcz;
          const radius: number = (1 - t) * AutoMovieGeometryMath.hypot(mx - gcx, my - gcy, mz - gcz)
            + t * AutoMovieGeometryMath.hypot(x - gcx, y - gcy, z - gcz);
          const scale: number = radius / AutoMovieGeometryMath.hypot(dx, dy, dz);
          x = gcx + scale * dx;
          y = gcy + scale * dy;
          z = gcz + scale * dz;
        } else if (rear % 2 !== 0) {
          if (row < 0) {
            x = (x + gcx) / 2;
            y = (y + gcy) / 2;
            z = (z + back[2]) / 2;
          }
          x = gcx + midpointScale * (x - gcx);
          y = gcy + midpointScale * (y - gcy);
          z = gcz + midpointScale * (z - gcz);
        }
        const station: number = i < frontRows ? eqRow + frontRows - i : Math.max(0, row);
        nextLoop[k] = builder.addVertexXYZ(x, y, z, globeOwner, station, col / globeSketch.rows[0]!.length);
      }
      builder.stitchLoops(prevLoop, nextLoop);
      prevLoop = nextLoop;
    }
    const globeApex: number = builder.addVertexXYZ(mirrorGlobe ? -back[0] : back[0], back[1], back[2], globeOwner, 0, 0);
    builder.capLoop(prevLoop, globeApex);

    if (symmetricEyes) builder.mirrorRegion(vStart, tStart, mirrorOwner);
    else if (isRight) builder.endRightRegion();
  }

  // Follow the same lateral stations from the vermilion into the vestibule.
  {
    const lipsSketch: IHumanSkinSketch = sketches.lips!;
    const slitSketch: IHumanSkinSketch = sketches.lipSlit!;
    const sacSketch: IHumanSkinSketch = sketches["mouth.sac"]!;
    const lipsOwner: number = partIndex.get("lips")!;
    const slitOwner: number = partIndex.get("lipSlit")!;
    const sacOwner: number = partIndex.get("mouth.sac")!;

    // Rotate the grid boundary to begin at the left commissure and traverse
    // the upper margin first. Its reflection now fixes both midline vertices.
    const boundary: number[] = holeLoops.get("mouth")!;
    const holeLoop: number[] = boundary.slice(mouthSide / 2).concat(boundary.slice(0, mouthSide / 2));
    const m: number = holeLoop.length;
    const half: number = m / 2;
    const middle: number = half / 2;
    const lipsMid: number = (lipsSketch.rows.length - 1) / 2;
    const slitMid: number = (slitSketch.rows.length - 1) / 2;
    const slitC: number = slitSketch.rows[0]!.length;
    const sacR: number = sacSketch.rows.length;
    const contactCol: number = (lipsSketch.rows[0]!.length - 4) / 2;
    const pairRingMirror = (ring: readonly number[]): void => {
      for (let k: number = 0; k < m; ++k) {
        const partner: number = (half + m - k) % m;
        if (k <= partner) builder.pairMirror(ring[k]!, ring[partner]!);
      }
    };

    // The slit terminates between the last common station and the first
    // additional lip station. Interpolate that location on the contact line.
    const last: number = lipsMid + slitMid;
    const x0: number = lipsSketch.rows[last]![contactCol]![0];
    const x1: number = lipsSketch.rows[last + 1]![contactCol]![0];
    const corner: number = slitMid + (slitSketch.end![0] - x0) / (x1 - x0);
    const lipStations: Float64Array = new Float64Array(m);
    const sampleLipLoopBuf = (depth: number, out: Float64Array): void => {
      for (let k: number = 0; k < m; ++k) {
        const side: number = middle - Math.min(k, m - k);
        const atCorner: boolean = Math.abs(side) === middle;
        // The outer skin extends beyond the slit. The two side rails follow
        // the dimple into the common endpoints of the opposing margins.
        const station: number = lipsMid + (atCorner
          ? Math.sign(side) * (corner + (1 - depth) * (lipsMid - corner))
          : side * (1 + (lipsMid / middle - 1) * (1 - depth)));
        const column: number = atCorner ? contactCol : contactCol * (k < half ? depth : 2 - depth);
        lipStations[k] = station;
        sampleSketchInto(lipsSketch, station, column, false, out, k * 3);
      }
    };
    const holePts: AutoMovieVector3Tuple[] = holeLoop.map((v) => builder.getPosition(v));
    const outerLipBuf: Float64Array = new Float64Array(m * 3);
    sampleLipLoopBuf(0, outerLipBuf);

    // Round the 4 rectangular corners of the oral hole into a smooth anatomical ellipse before seating!
    const mouthTmpX: Float64Array = new Float64Array(m);
    const mouthTmpY: Float64Array = new Float64Array(m);
    const mouthTmpZ: Float64Array = new Float64Array(m);
    for (let pass: number = 0; pass < 2; ++pass) {
      for (let k: number = 0; k < m; ++k) {
        const km: number = k === 0 ? m - 1 : k - 1;
        const kp: number = k + 1 === m ? 0 : k + 1;
        mouthTmpX[k] = 0.25 * holePts[km]![0] + 0.5 * holePts[k]![0] + 0.25 * holePts[kp]![0];
        mouthTmpY[k] = 0.25 * holePts[km]![1] + 0.5 * holePts[k]![1] + 0.25 * holePts[kp]![1];
        mouthTmpZ[k] = 0.25 * holePts[km]![2] + 0.5 * holePts[k]![2] + 0.25 * holePts[kp]![2];
      }
      for (let k: number = 0; k < m; ++k) {
        holePts[k] = [mouthTmpX[k]!, mouthTmpY[k]!, mouthTmpZ[k]!];
        builder.setPositionXYZ(holeLoop[k]!, mouthTmpX[k]!, mouthTmpY[k]!, mouthTmpZ[k]!);
      }
    }

    // Seat head oral hole rim gently flush with outer perioral skin (avoiding sharp lower-lip corner dimples!).
    const wRim: number = Math.min(0.7, Math.max(0.55, 0.7 - 0.04 * widths.lips));
    for (let k: number = 0; k < m; ++k) {
      const lo: number = k * 3;
      const hp = holePts[k]!;
      const bx: number = hp[0] + wRim * (outerLipBuf[lo]! - hp[0]);
      const by: number = hp[1] + wRim * (outerLipBuf[lo + 1]! - hp[1]);
      const bz: number = hp[2] + (outerLipBuf[lo + 2]! > hp[2] ? 0.85 : wRim) * (outerLipBuf[lo + 2]! - hp[2]);
      builder.setPositionXYZ(holeLoop[k]!, bx, by, bz);
      holePts[k] = [bx, by, bz];
    }

    const lipDepths: readonly number[] = [0.08, 0.28, 0.58, 0.84, 1.0];
    const lipRingBuf: Float64Array = new Float64Array(m * 3);
    let prevLoop: number[] = holeLoop;
    for (let d: number = 0; d < lipDepths.length; ++d) {
      const t: number = lipDepths[d]!;
      sampleLipLoopBuf(t, lipRingBuf);
      const nextLoop: number[] = new Array<number>(m);
      for (let k: number = 0; k < m; ++k) {
        const lo: number = k * 3;
        let x: number = lipRingBuf[lo]!;
        let y: number = lipRingBuf[lo + 1]!;
        let z: number = lipRingBuf[lo + 2]!;
        if (d === 0) {
          const hp = holePts[k]!;
          x = 0.35 * hp[0] + 0.65 * x;
          y = 0.35 * hp[1] + 0.65 * y;
          z = 0.35 * hp[2] + 0.65 * z;
        }
        nextLoop[k] = builder.addVertexXYZ(x, y, z, lipsOwner, lipStations[k]!, t);
      }
      pairRingMirror(nextLoop);
      // Opposing margins meet at the same contact point. Both diagonals
      // beside a commissure must run to its inner vertex, or the upper and
      // lower sheets emit coincident triangles along the closing seam.
      for (let k: number = 0; k < m; ++k) {
        const j: number = (k + 1) % m;
        const a: number = prevLoop[k]!;
        const b: number = prevLoop[j]!;
        const c: number = nextLoop[j]!;
        const d: number = nextLoop[k]!;
        if (k % half === 0) {
          builder.addTri(a, b, d);
          builder.addTri(b, c, d);
        } else if (j % half === 0) {
          builder.addTri(a, b, c);
          builder.addTri(a, c, d);
        } else builder.addQuad(a, b, c, d);
      }
      prevLoop = nextLoop;
    }
    builder.recordPath("lip.upper", prevLoop.slice(0, half + 1));
    builder.recordPath("lip.lower", [prevLoop[0]!, ...prevLoop.slice(half).reverse()]);

    // Roof columns 3..5 and floor columns 9..7 describe the parted walls.
    // Start each side wall at the cutter pole, then follow its last section
    // midway between the roof and floor towards the oral lining.
    for (let column: number = 3; column < slitC / 2; ++column) {
      const nextLoop: number[] = new Array<number>(m);
      for (let k: number = 0; k < m; ++k) {
        const side: number = middle - Math.min(k, m - k);
        const atCorner: boolean = Math.abs(side) === middle;
        const row: number = slitMid + (atCorner ? Math.sign(side) * slitMid : side);
        const col: number = k < half ? column : slitC - column;
        const p: AutoMovieVector3Tuple = slitSketch.rows[row]![col]!;
        if (atCorner) {
          const pole: AutoMovieVector3Tuple = k === 0 ? slitSketch.end! : slitSketch.start!;
          const other: AutoMovieVector3Tuple = slitSketch.rows[row]![slitC - col]!;
          const point: AutoMovieVector3Tuple = column === 3 ? pole : [p[0], (p[1] + other[1]) / 2, p[2]];
          nextLoop[k] = builder.addVertexXYZ(point[0], point[1], point[2], slitOwner, row, 0.5);
        } else {
          nextLoop[k] = builder.addVertexXYZ(p[0], p[1], p[2], slitOwner, row, col / slitC);
        }
      }
      pairRingMirror(nextLoop);
      builder.stitchLoops(prevLoop, nextLoop);
      if (column === 3) {
        builder.recordPath("slit.upper", nextLoop.slice(0, half + 1));
        builder.recordPath("slit.lower", [nextLoop[0]!, ...nextLoop.slice(half).reverse()]);
      }
      prevLoop = nextLoop;
    }

    // The closed sac's anterior cap occupies the same space as the slit.
    // Join at the first section entirely behind both walls of the slit.
    let back: number = Infinity;
    for (const v of prevLoop) back = Math.min(back, builder.getPosition(v)[2]);
    let sacFrontRow: number = sacR - 1;
    while (sacFrontRow > 0 && sacSketch.rows[sacFrontRow]!.some((p) => p[2] >= back)) --sacFrontRow;
    const sacCount: number = sacSketch.rows[sacFrontRow]!.length;
    for (let si: number = 0; si <= 4; ++si) {
      const rf: number = sacFrontRow * (1 - si / 4);
      const nextLoop: number[] = new Array<number>(m);
      for (let k: number = 0; k < m; ++k) {
        const phase: number = ((middle + m - k) % m) / m;
        sampleSketchInto(sacSketch, rf, phase * sacCount, false, ptBuf, 0);
        nextLoop[k] = builder.addVertexXYZ(ptBuf[0]!, ptBuf[1]!, ptBuf[2]!, sacOwner, rf, phase);
      }
      pairRingMirror(nextLoop);
      builder.stitchLoops(prevLoop, nextLoop);
      prevLoop = nextLoop;
    }
    const sacBackPos: AutoMovieVector3Tuple = sacSketch.start
      ? [sacSketch.start[0], sacSketch.start[1], sacSketch.start[2]]
      : skinStationCentre(sacSketch, 0, false);
    const sacApex: number = builder.addVertex({
      pos: sacBackPos,
      owner: sacOwner,
      station: 0,
      share: 0,
    });
    builder.pairMirror(sacApex, sacApex);
    builder.capLoop(prevLoop, sacApex);
  }

  // 3. Stitch Left & Right Recessed Nostril Pockets (12-vertex holes).
  const symmetricNostrils: boolean = sketches["nostril.right"] === undefined;
  for (const side of (symmetricNostrils ? ["left"] : ["left", "right"]) as readonly ("left" | "right")[]) {
    const vStart: number = builder.vertexCount;
    const tStart: number = builder.triangleCount;
    const isRight: boolean = side === "right";
    const nostrilSketch: IHumanSkinSketch =
      (isRight ? sketches["nostril.right"] : undefined) ?? sketches.nostril!;
    // Right `.right` sketches are authored in left space, so always reflect when `isRight`!
    const mirrorX: boolean = isRight;
    const nostrilOwner: number = partIndex.get(isRight ? "nostril.right" : "nostril")!;
    const leftLoop: number[] = holeLoops.get("nostril.left")!;
    const holeLoop: number[] = isRight ? builder.beginRightRegion(leftLoop) : leftLoop;
    const m: number = holeLoop.length;
    const nR: number = nostrilSketch.rows.length;
    const openingRow: number = Math.min(nR - 1, 1); // drawHumanNostril.ts: row 0 is outside, row 1 is the opening!
    const holePts: AutoMovieVector3Tuple[] = holeLoop.map((v) => builder.getPosition(v));
    const throat: number = Math.min(nR - 1, openingRow + 3);
    const colMap: Float64Array = alignSkinRing(nostrilSketch, throat, holePts, mirrorX);
    const endPos: AutoMovieVector3Tuple = nostrilSketch.end
      ? [mirrorX ? -nostrilSketch.end[0] : nostrilSketch.end[0], nostrilSketch.end[1], nostrilSketch.end[2]]
      : skinStationCentre(nostrilSketch, nR - 1, mirrorX);

    // Keep the recessed nostril sleeve strictly inside the projected ala opening so
    // the wider base-head cutter cannot pierce the outer nasal wing wall.
    const holeCenter: AutoMovieVector3Tuple = [0, 0, 0];
    for (const p of holePts) {
      holeCenter[0] += p[0] / m;
      holeCenter[1] += p[1] / m;
      holeCenter[2] += p[2] / m;
    }
    const nostrilSuffix: string = isRight ? ".right" : "";
    let prevLoop: number[] = holeLoop;
    for (let i: number = 0; i <= 4; ++i) {
      const rf: number = i === 0 ? openingRow : throat + (nR - 1 - throat) * (i / 4);
      const nextLoop: number[] = new Array<number>(m);
      const inwardFrac: number = (i + 1) / 6;
      const shrink: number = 1 - 0.14 * (i + 1);
      for (let k: number = 0; k < m; ++k) {
        const hp = holePts[k]!;
        const axX: number = holeCenter[0] + inwardFrac * (endPos[0] - holeCenter[0]);
        const axY: number = holeCenter[1] + inwardFrac * (endPos[1] - holeCenter[1]);
        const axZ: number = holeCenter[2] + inwardFrac * (endPos[2] - holeCenter[2]);
        const coneX: number = axX + shrink * (hp[0] - holeCenter[0]);
        const coneY: number = axY + shrink * (hp[1] - holeCenter[1]);
        const coneZ: number = axZ + shrink * (hp[2] - holeCenter[2]);
        sampleSketchInto(nostrilSketch, rf, colMap[k]!, mirrorX, ptBuf, 0);
        const wSketch: number = i === 0 ? 0 : 0.35 * (i / 4);
        const x: number = coneX + wSketch * (ptBuf[0]! - coneX);
        const y: number = coneY + wSketch * (ptBuf[1]! - coneY);
        const z: number = coneZ + wSketch * (ptBuf[2]! - coneZ);
        nextLoop[k] = builder.addVertexXYZ(x, y, z, nostrilOwner, rf, k / m);
      }
      builder.stitchLoops(prevLoop, nextLoop);
      if (i === 0) builder.recordBoundary(`nostril${nostrilSuffix}`, nextLoop);
      prevLoop = nextLoop;
    }
    const apex: number = builder.addVertex({
      pos: endPos,
      owner: nostrilOwner,
      station: nR - 1,
      share: 0,
    });
    builder.capLoop(prevLoop, apex);

    if (symmetricNostrils) builder.mirrorRegion(vStart, tStart, mirrorOwner);
    else if (isRight) builder.endRightRegion();
  }

  // 4. Stitch Left & Right Ears (`ear` + true inward `earHollow` concha bowl & auditory meatus).
  const symmetricEars: boolean =
    sketches["ear.right"] === undefined && sketches["earHollow.right"] === undefined;
  for (const side of (symmetricEars ? ["left"] : ["left", "right"]) as readonly ("left" | "right")[]) {
    const vStart: number = builder.vertexCount;
    const tStart: number = builder.triangleCount;
    const isRight: boolean = side === "right";
    const earSketch: IHumanSkinSketch =
      (isRight ? sketches["ear.right"] : undefined) ?? sketches.ear!;
    const hollowSketch: IHumanSkinSketch =
      (isRight ? sketches["earHollow.right"] : undefined) ?? sketches.earHollow!;
    const mirrorEar: boolean = isRight;
    const mirrorHollow: boolean = isRight;
    const earOwner: number = partIndex.get(isRight ? "ear.right" : "ear")!;
    const hollowOwner: number = partIndex.get(isRight ? "earHollow.right" : "earHollow")!;

    const leftLoop: number[] = holeLoops.get("ear.left")!;
    const holeLoop: number[] = isRight ? builder.beginRightRegion(leftLoop) : leftLoop;
    const m: number = holeLoop.length; // 36
    const eR: number = earSketch.rows.length;
    const eC: number = earSketch.rows[0]!.length;
    // Trim the buried back of the helix and the overlapping concha floor.
    const rootRow: number = Math.round(0.72 * (eR - 1));
    const conchaRow: number = Math.min(rootRow - 1, Math.round(0.19 * (eR - 1)));

    const holePts: AutoMovieVector3Tuple[] = holeLoop.map((v) => builder.getPosition(v));
    const earCols: Float64Array = alignSkinRing(earSketch, rootRow, holePts, mirrorEar);

    // Declared widths.ear (~7 mm) shapes the 2-ring preauricular/postauricular root transition.
    const earSuffix: string = isRight ? ".right" : "";
    const earSteps: number = 12;
    const rootBlend0: number = Math.min(0.6, Math.max(0.35, 1 - widths.ear * 0.065));
    let prevLoop: number[] = holeLoop;
    for (let s: number = 0; s <= earSteps; ++s) {
      const t: number = s / earSteps;
      const rf: number = rootRow + t * (conchaRow - rootRow);
      const nextLoop: number[] = new Array<number>(m);
      for (let k: number = 0; k < m; ++k) {
        sampleSketchInto(earSketch, rf, earCols[k]!, mirrorEar, ptBuf, 0);
        let x: number = ptBuf[0]!;
        let y: number = ptBuf[1]!;
        let z: number = ptBuf[2]!;
        if (s === 0) {
          const hp = holePts[k]!;
          x = hp[0] + rootBlend0 * (x - hp[0]);
          y = hp[1] + rootBlend0 * (y - hp[1]);
          z = hp[2] + rootBlend0 * (z - hp[2]);
        } else if (s === 1) {
          const hp = holePts[k]!;
          const w1: number = 0.5 * (1 + rootBlend0);
          x = hp[0] + w1 * (x - hp[0]);
          y = hp[1] + w1 * (y - hp[1]);
          z = hp[2] + w1 * (z - hp[2]);
        }
        nextLoop[k] = builder.addVertexXYZ(x, y, z, earOwner, rf, earCols[k]! / eC);
        if (s <= 1) seamVertices.add(nextLoop[k]!);
      }
      builder.stitchLoops(prevLoop, nextLoop);
      if (s === 0) builder.recordBoundary(`ear${earSuffix}`, nextLoop);
      prevLoop = nextLoop;
    }

    // Carve the true declared `earHollow` concha bowl & external auditory canal stepping strictly INWARD
    // (row 2 -> row 1 -> row 0 -> deep canal floor) so the concha bowl has its exact anatomical depth!
    const ehR: number = hollowSketch.rows.length;
    const ehC: number = hollowSketch.rows[0]!.length;
    const ehEntryRow: number = Math.min(ehR - 1, 2);
    const conchaPts: AutoMovieVector3Tuple[] = prevLoop.map((v) => builder.getPosition(v));
    const hollowCols: Float64Array = alignSkinRing(
      hollowSketch,
      ehEntryRow,
      conchaPts,
      mirrorHollow,
    );
    const prevAbsX: Float64Array = new Float64Array(m);
    for (let k: number = 0; k < m; ++k) prevAbsX[k] = Math.abs(conchaPts[k]![0]);
    const signX: number = isRight ? -1 : 1;

    const hollowRows: readonly number[] = [ehEntryRow, Math.min(ehR - 1, 1), 0];
    let minDeepAbsX: number = Infinity;
    let sumDeepY: number = 0;
    let sumDeepZ: number = 0;
    for (let i: number = 0; i < hollowRows.length; ++i) {
      const rf: number = hollowRows[i]!;
      const nextLoop: number[] = new Array<number>(m);
      for (let k: number = 0; k < m; ++k) {
        sampleSketchInto(hollowSketch, rf, hollowCols[k]!, mirrorHollow, ptBuf, 0);
        const targetAbsX: number = Math.min(prevAbsX[k]! - 0.85, Math.abs(ptBuf[0]!));
        prevAbsX[k] = targetAbsX;
        const x: number = signX * targetAbsX;
        const y: number = ptBuf[1]!;
        const z: number = ptBuf[2]!;
        if (i === hollowRows.length - 1) {
          if (targetAbsX < minDeepAbsX) minDeepAbsX = targetAbsX;
          sumDeepY += y;
          sumDeepZ += z;
        }
        nextLoop[k] = builder.addVertexXYZ(x, y, z, hollowOwner, rf, hollowCols[k]! / ehC);
      }
      builder.stitchLoops(prevLoop, nextLoop);
      if (i === 0) builder.recordBoundary(`earHollow${earSuffix}`, nextLoop);
      prevLoop = nextLoop;
    }
    const canalCenter: AutoMovieVector3Tuple = hollowSketch.start
      ? [
          signX * Math.min(minDeepAbsX - 1.2, Math.abs(hollowSketch.start[0])),
          hollowSketch.start[1],
          hollowSketch.start[2],
        ]
      : [signX * (minDeepAbsX - 1.2), sumDeepY / m, sumDeepZ / m];
    const hollowApex: number = builder.addVertex({
      pos: canalCenter,
      owner: hollowOwner,
      station: 0,
      share: 0,
    });
    builder.capLoop(prevLoop, hollowApex);

    if (symmetricEars) builder.mirrorRegion(vStart, tStart, mirrorOwner);
    else if (isRight) builder.endRightRegion();
  }

  return bottomLoop;
}
