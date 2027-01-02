import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { ARM_COLS } from "./ARM_COLS";
import type { HumanSkinManifold } from "./HumanSkinManifold";
import type { IHumanJoinWidths } from "./IHumanJoinWidths";
import type { IManifoldVertexSample } from "./IManifoldVertexSample";
import { SKIN_FINGERS } from "./SKIN_FINGERS";
import { alignSkinRing } from "./alignSkinRing";
import { buildSkinDigit } from "./buildSkinDigit";
import { easeSkinCollar } from "./easeSkinCollar";
import { findRowByPlace } from "./findRowByPlace";
import { mixPoint } from "./mixPoint";
import { resolveSketchPlaces } from "./resolveSketchPlaces";
import { reverseLoop } from "./reverseLoop";
import { sampleSketchInto } from "./sampleSketchInto";
import { sampleSketchStation } from "./sampleSketchStation";
import { skinStationCentre } from "./skinStationCentre";
import { spanSkinDigits } from "./spanSkinDigits";

/**
 * Build one arm + palm + thumb + 4 fingers + 5 nails stitched seamlessly into the trunk's
 * 40-vertex shoulder hole loop using a variable-row anatomical deltoid/axilla collar.
 */
export function buildSkinArm(
  builder: HumanSkinManifold,
  side: "left" | "right",
  shoulderHoleLoop: readonly number[],
  sketches: Readonly<Record<string, IHumanSkinSketch>>,
  partIndex: ReadonlyMap<string, number>,
  seamVertices: Set<number>,
  widths: IHumanJoinWidths,
  axillaPlace: number,
  shoulderCollarVertices?: number[],
): void {
  const isRight: boolean = side === "right";
  const suffix: string = isRight ? ".right" : "";
  const armSketch: IHumanSkinSketch = (isRight ? sketches["arm.right"] : undefined) ?? sketches.arm!;
  // Every `.right` sketch is authored in left space (`composeHumanSkin.ts`), so always reflect when `isRight`!
  const mirrorArm: boolean = isRight;
  const armOwner: number = partIndex.get(`arm${suffix}`)!;
  const armPlaces: readonly number[] = resolveSketchPlaces(armSketch);
  const armC: number = armSketch.rows[0]!.length;

  const rShoulderMid: number = findRowByPlace(armPlaces, 0.96);
  // The axillary tape is the first complete arm profile beyond the deltoid.
  const rAxilla: number = findRowByPlace(armPlaces, 1.18);
  const rClear: number = findRowByPlace(armPlaces, axillaPlace);
  // Stop palm cleanly at MCP knuckle web line (pl ~4.24, full 42 mm palm breadth) before the distal cap shrinks!
  const rPalmEnd: number = findRowByPlace(armPlaces, 4.24);
  const holePts: AutoMovieVector3Tuple[] = shoulderHoleLoop.map((v) => builder.getPosition(v));
  // Round the 4 rectangular corners of the trunk shoulder cutout into a smooth elliptical aperture
  // (eliminates the sharp anterior/posterior axilla corner folds before arm alignment!).
  const shM: number = holePts.length;
  const shTmpX: Float64Array = new Float64Array(shM);
  const shTmpY: Float64Array = new Float64Array(shM);
  const shTmpZ: Float64Array = new Float64Array(shM);
  for (let pass: number = 0; pass < 3; ++pass) {
    for (let k: number = 0; k < shM; ++k) {
      const km: number = k === 0 ? shM - 1 : k - 1;
      const kp: number = k + 1 === shM ? 0 : k + 1;
      shTmpX[k] = 0.25 * holePts[km]![0] + 0.5 * holePts[k]![0] + 0.25 * holePts[kp]![0];
      shTmpY[k] = 0.25 * holePts[km]![1] + 0.5 * holePts[k]![1] + 0.25 * holePts[kp]![1];
      shTmpZ[k] = 0.25 * holePts[km]![2] + 0.5 * holePts[k]![2] + 0.25 * holePts[kp]![2];
    }
    for (let k: number = 0; k < shM; ++k) {
      holePts[k] = [shTmpX[k]!, shTmpY[k]!, shTmpZ[k]!];
      builder.setPositionXYZ(shoulderHoleLoop[k]!, shTmpX[k]!, shTmpY[k]!, shTmpZ[k]!);
    }
  }
  const armCols: Float64Array = alignSkinRing(armSketch, rShoulderMid, holePts, mirrorArm);

  const thumbSketch: IHumanSkinSketch =
    (isRight ? sketches["thumb.right"] : undefined) ?? sketches.thumb!;
  const mirrorThumb: boolean = isRight;
  const thumbMidRoot: AutoMovieVector3Tuple = skinStationCentre(
    thumbSketch,
    findRowByPlace(resolveSketchPlaces(thumbSketch), 1.15),
    mirrorThumb,
  );
  const ptBuf: Float64Array = new Float64Array(3);
  const palmTestRow: number = Math.round(rShoulderMid + 0.88 * (rPalmEnd - rShoulderMid));
  let bestThumbC: number = 0;
  let bestThumbD2: number = Infinity;
  for (let c: number = 0; c < ARM_COLS; ++c) {
    const k: number = (ARM_COLS - c) % ARM_COLS;
    sampleSketchInto(armSketch, palmTestRow, armCols[k]!, mirrorArm, ptBuf, 0);
    const dx = ptBuf[0]! - thumbMidRoot[0];
    const dy = ptBuf[1]! - thumbMidRoot[1];
    const dz = ptBuf[2]! - thumbMidRoot[2];
    const d2: number = dx * dx + dy * dy + dz * dz;
    if (d2 < bestThumbD2) {
      bestThumbD2 = d2;
      bestThumbC = c;
    }
  }

  // Non-uniform arm row spacing: denser on shoulder collar (r=0..6) to eliminate long deltoid edges!
  const untilElbow: number = (findRowByPlace(armPlaces, 2) - rAxilla) / (rPalmEnd - rAxilla);
  let topY: number = -Infinity;
  let bottomY: number = Infinity;
  for (const p of holePts) {
    topY = Math.max(topY, p[1]);
    bottomY = Math.min(bottomY, p[1]);
  }
  const height: number = Math.max(1, (topY - bottomY) / 2);
  const ARM_ROWS: number = 30;
  const thumbC0: number = ((bestThumbC - 2) % ARM_COLS + ARM_COLS) % ARM_COLS;
  const { grid: armGrid, bottomLoop, topLoop, holeLoops } = builder.buildCylinderGrid(
    ARM_ROWS,
    ARM_COLS,
    [{ id: "thumb", r0: 23, r1: 27, c0: thumbC0, c1: thumbC0 + 4 }],
    (r, c): IManifoldVertexSample => {
      const k: number = (ARM_COLS - c) % ARM_COLS;
      const t: number = easeSkinCollar(r / (ARM_ROWS - 1));
      // Keep the buried shoulder cap out of the visible bridge. Match
      // the whole perimeter to one continuous section of the upper arm.
      // More of the inner arm can lie inside a broad chest. Preserve the
      // deltoid crest and converge on the original schedule by the elbow.
      const inner: number = Math.min(1, (topY - holePts[k]![1]) / height);
      const rf: number = rAxilla + t * (rPalmEnd - rAxilla)
        + inner * (rClear - rAxilla) * Math.max(0, 1 - t / untilElbow);
      const colF: number = armCols[k]!;
      sampleSketchInto(armSketch, rf, colF, mirrorArm, ptBuf, 0);
      let x: number = ptBuf[0]!;
      let y: number = ptBuf[1]!;
      let z: number = ptBuf[2]!;
      if (r <= 2) {
        const hp = holePts[k]!;
        const w: number = r === 0 ? 0.35 : r === 1 ? 0.72 : 0.92;
        x = hp[0] + w * (x - hp[0]);
        y = hp[1] + w * (y - hp[1]);
        z = hp[2] + w * (z - hp[2]);
      }
      return {
        pos: [x, y, z],
        owner: armOwner,
        station: sampleSketchStation(armPlaces, rf, false),
        share: colF / armC,
      };
    },
  );
  const weldedBottom: number[] = reverseLoop(bottomLoop);
  builder.stitchLoops(shoulderHoleLoop, weldedBottom);
  for (const v of shoulderHoleLoop) {
    seamVertices.add(v);
    shoulderCollarVertices?.push(v);
  }
  for (const v of weldedBottom) seamVertices.add(v);
  if (shoulderCollarVertices !== undefined) {
    for (let r: number = 0; r <= 4; ++r) {
      for (let c: number = 0; c < ARM_COLS; ++c) {
        const v: number = armGrid[r * ARM_COLS + c]!;
        if (v >= 0) {
          shoulderCollarVertices.push(v);
          if (r <= 2) seamVertices.add(v);
        }
      }
    }
  }

  const thumbHoleLoop: number[] = holeLoops.get("thumb")!;
  builder.recordBoundary(`thumb.root${suffix}`, thumbHoleLoop);
  const thumbNailSketch: IHumanSkinSketch =
    (isRight ? sketches["thumbNail.right"] : undefined) ?? sketches.thumbNail!;
  buildSkinDigit(
    builder,
    thumbHoleLoop,
    thumbSketch,
    thumbNailSketch,
    mirrorThumb,
    partIndex.get(`thumb${suffix}`)!,
    partIndex.get(`thumbNail${suffix}`)!,
    widths.nailOf("thumbNail"),
    10,
    seamVertices,
    "thumb",
  );

  const fingerData = SKIN_FINGERS.map((name) => {
    const sketch: IHumanSkinSketch =
      (isRight ? sketches[`${name}.right`] : undefined) ?? sketches[name]!;
    const nail: IHumanSkinSketch =
      (isRight ? sketches[`${name}Nail.right`] : undefined) ?? sketches[`${name}Nail`]!;
    const mirror: boolean = isRight;
    const center: AutoMovieVector3Tuple = skinStationCentre(
      sketch,
      findRowByPlace(resolveSketchPlaces(sketch), 1.05),
      mirror,
    );
    return { name, sketch, nail, mirror, center };
  });
  const palmRing: number[] = spanSkinDigits(builder, topLoop, fingerData[0]!.center, fingerData[3]!.center);
  builder.recordBoundary(`palm${suffix}`, palmRing);
  const palmStation: number = sampleSketchStation(armPlaces, rPalmEnd, false);
  const fingerRoots: number[][] = builder.splitRingComb(
    palmRing,
    [6, 4, 4, 6],
    4,
    (_bridgeIdx, step, total, topV, botV): IManifoldVertexSample => ({
      pos: mixPoint(builder.getPosition(topV), builder.getPosition(botV), step / total),
      owner: armOwner,
      station: palmStation,
      share: 0.5,
    }),
  );
  for (let i: number = 0; i < 4; ++i) {
    const f = fingerData[i]!;
    buildSkinDigit(
      builder,
      fingerRoots[i]!,
      f.sketch,
      f.nail,
      f.mirror,
      partIndex.get(`${f.name}${suffix}`)!,
      partIndex.get(`${f.name}Nail${suffix}`)!,
      widths.nailOf(`${f.name}Nail`),
      10,
      seamVertices,
      f.name,
    );
  }
}
