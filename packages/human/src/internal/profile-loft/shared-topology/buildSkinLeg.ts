import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { HumanSkinManifold } from "./HumanSkinManifold";
import type { IHumanJoinWidths } from "./IHumanJoinWidths";
import type { IManifoldVertexSample } from "./IManifoldVertexSample";
import { LEG_COLS } from "./LEG_COLS";
import { SKIN_TOES } from "./SKIN_TOES";
import { alignSkinRing } from "./alignSkinRing";
import { buildSkinDigit } from "./buildSkinDigit";
import { easeSkinCollar } from "./easeSkinCollar";
import { findRowByPlace } from "./findRowByPlace";
import { mixPoint } from "./mixPoint";
import { nearestSketchStation } from "./nearestSketchStation";
import { resolveSketchPlaces } from "./resolveSketchPlaces";
import { reverseLoop } from "./reverseLoop";
import { rotateSkinLoop } from "./rotateSkinLoop";
import { sampleSketchInto } from "./sampleSketchInto";
import { sampleSketchStation } from "./sampleSketchStation";
import { skinStationCentre } from "./skinStationCentre";
import { spanSkinDigits } from "./spanSkinDigits";

const FOOT_COLS: number = 48;

/**
 * Build one leg + foot + 5 toes + 5 nails stitched seamlessly from the trunk's 40-vertex
 * hip/groin bifurcation loop with variable-row anatomical hip collar and monotonic toe web exit.
 */
export function buildSkinLeg(
  builder: HumanSkinManifold,
  side: "left" | "right",
  hipLoop: readonly number[],
  sketches: Readonly<Record<string, IHumanSkinSketch>>,
  partIndex: ReadonlyMap<string, number>,
  seamVertices: Set<number>,
  widths: IHumanJoinWidths,
  hipCollarVertices?: number[],
): void {
  const isRight: boolean = side === "right";
  const suffix: string = isRight ? ".right" : "";
  const legSketch: IHumanSkinSketch = (isRight ? sketches["leg.right"] : undefined) ?? sketches.leg!;
  const footSketch: IHumanSkinSketch = (isRight ? sketches["foot.right"] : undefined) ?? sketches.foot!;
  const mirrorLeg: boolean = isRight;
  const mirrorFoot: boolean = isRight;
  const legOwner: number = partIndex.get(`leg${suffix}`)!;
  const footOwner: number = partIndex.get(`foot${suffix}`)!;
  const legPlaces: readonly number[] = resolveSketchPlaces(legSketch);
  const footPlaces: readonly number[] = resolveSketchPlaces(footSketch);
  const legRCount: number = legSketch.rows.length;
  const legC: number = legSketch.rows[0]!.length;
  const footR: number = footSketch.rows.length;
  const footC: number = footSketch.rows[0]!.length;

  // End foot cleanly at the metatarsal-head web line (place ~0.85) behind all 5 toe roots!
  const rFootDistal: number = Math.min(footR - 1, findRowByPlace(footPlaces, 0.85));
  const ptBuf: Float64Array = new Float64Array(3);
  const FOOT_ROWS: number = 18;
  const { bottomLoop: heelLoop, topLoop: forefootLoop, holeLoops: footHoles } =
    builder.buildCylinderGrid(
      FOOT_ROWS,
      FOOT_COLS,
      [{ id: "ankle", r0: 2, r1: 10, c0: 6, c1: 18 }],
      (r, c): IManifoldVertexSample => {
        const t: number = r / (FOOT_ROWS - 1);
        const rf: number = t * rFootDistal;
        const colF: number = (c / FOOT_COLS) * footC;
        sampleSketchInto(footSketch, rf, colF, mirrorFoot, ptBuf, 0);
        return {
          pos: [ptBuf[0]!, ptBuf[1]!, ptBuf[2]!],
          owner: footOwner,
          station: sampleSketchStation(footPlaces, rf, false),
          share: c / FOOT_COLS,
        };
      },
    );

  const heelPos: AutoMovieVector3Tuple = footSketch.start
    ? [mirrorFoot ? -footSketch.start[0] : footSketch.start[0], footSketch.start[1], footSketch.start[2]]
    : skinStationCentre(footSketch, 0, mirrorFoot);
  const heelApex: number = builder.addVertex({
    pos: heelPos,
    owner: footOwner,
    station: footPlaces[0] ?? 0,
    share: 0,
  });
  builder.capLoop(heelLoop, heelApex);
  builder.recordBoundary(`heel${suffix}`, heelLoop);

  const ankleHoleLoop: number[] = footHoles.get("ankle")!;
  const targetAnkleLoop: number[] = reverseLoop(ankleHoleLoop);
  const anklePts: AutoMovieVector3Tuple[] = targetAnkleLoop.map((v) => builder.getPosition(v));
  const hipPts: AutoMovieVector3Tuple[] = hipLoop.map((v) => builder.getPosition(v));

  let hipY: number = 0;
  for (const p of hipPts) hipY += p[1];
  hipY /= hipPts.length;
  let rLegBase: number = findRowByPlace(legPlaces, 0.08);
  const hipDrop: number = Math.max(14, widths.hip * 0.9);
  for (let r: number = 0; r < legRCount - 4; ++r) {
    const c = skinStationCentre(legSketch, r, mirrorLeg);
    if (c[1] <= hipY - hipDrop) {
      rLegBase = r;
      break;
    }
  }
  const rLegAnkle: number = findRowByPlace(legPlaces, 1.94);
  const legCols: Float64Array = alignSkinRing(legSketch, rLegBase, hipPts, mirrorLeg);

  // Per-column anatomical hip/groin exit row (lateral trochanter vs medial crotch saddle):
  const hipExitRow: Float64Array = new Float64Array(LEG_COLS);
  const hipSearchMax: number = Math.min(legRCount - 6, rLegBase + Math.max(8, Math.round(0.24 * legRCount)));
  for (let k: number = 0; k < LEG_COLS; ++k) {
    const hp = hipPts[k]!;
    hipExitRow[k] = nearestSketchStation(
      legSketch,
      legCols[k]!,
      hp[0],
      hp[1],
      hp[2],
      0,
      hipSearchMax,
      mirrorLeg,
    );
    // An oblique thigh can be nearest to the rim on the hidden side of
    // the pelvic cap. Intersect this generator with the rim height first.
    let row: number = hipExitRow[k]!;
    sampleSketchInto(legSketch, row, legCols[k]!, mirrorLeg, ptBuf, 0);
    let above: number = ptBuf[1]! - hp[1];
    while (above > 0 && row < hipSearchMax) {
      const next: number = Math.floor(row) + 1;
      sampleSketchInto(legSketch, next, legCols[k]!, mirrorLeg, ptBuf, 0);
      const height: number = ptBuf[1]! - hp[1];
      row = height < 0 ? row + ((next - row) * above) / (above - height) : next;
      above = height;
    }
    hipExitRow[k] = row;
  }
  const tmpHip: Float64Array = new Float64Array(LEG_COLS);
  const hipSmoothPasses: number = widths.hip > 18 ? 3 : 2;
  for (let pass: number = 0; pass < hipSmoothPasses; ++pass) {
    for (let k: number = 0; k < LEG_COLS; ++k) {
      const km: number = k === 0 ? LEG_COLS - 1 : k - 1;
      const kp: number = k + 1 === LEG_COLS ? 0 : k + 1;
      tmpHip[k] = 0.25 * hipExitRow[km]! + 0.5 * hipExitRow[k]! + 0.25 * hipExitRow[kp]!;
    }
    hipExitRow.set(tmpHip);
  }

  const legAnkleBuf: Float64Array = new Float64Array(LEG_COLS * 3);
  for (let k: number = 0; k < LEG_COLS; ++k) {
    sampleSketchInto(legSketch, rLegAnkle, legCols[k]!, mirrorLeg, legAnkleBuf, k * 3);
  }
  let bestAnkleShift: number = 0;
  let bestAnkleScore: number = Infinity;
  for (let shift: number = 0; shift < LEG_COLS; ++shift) {
    let score: number = 0;
    for (let k: number = 0; k < LEG_COLS; k += 2) {
      const ao: number = k * 3;
      const b = anklePts[(shift + k) % LEG_COLS]!;
      const dx: number = legAnkleBuf[ao]! - b[0];
      const dy: number = legAnkleBuf[ao + 1]! - b[1];
      const dz: number = legAnkleBuf[ao + 2]! - b[2];
      score += dx * dx + dy * dy + dz * dz;
    }
    if (score < bestAnkleScore) {
      bestAnkleScore = score;
      bestAnkleShift = shift;
    }
  }
  const alignedAnkleLoop: number[] = rotateSkinLoop(targetAnkleLoop, bestAnkleShift);
  const alignedAnklePts: AutoMovieVector3Tuple[] = alignedAnkleLoop.map((v) => builder.getPosition(v));

  const LEG_RINGS: number = 34;
  let prevLoop: readonly number[] = hipLoop;
  for (let i: number = 0; i < LEG_RINGS; ++i) {
    const t: number = easeSkinCollar((i + 1) / (LEG_RINGS + 1));
    const nextLoop: number[] = new Array<number>(LEG_COLS);
    for (let k: number = 0; k < LEG_COLS; ++k) {
      // Strictly monotonic row mapping from per-column hip exit row to ankle (guarantees dr/dt > 0, zero foldback!).
      const localStart: number = hipExitRow[k]!;
      const rf: number = localStart + t * (rLegAnkle - localStart);
      sampleSketchInto(legSketch, rf, legCols[k]!, mirrorLeg, ptBuf, 0);
      let x: number = ptBuf[0]!;
      let y: number = ptBuf[1]!;
      let z: number = ptBuf[2]!;
      if (i <= 2) {
        const hp = hipPts[k]!;
        const w: number = i === 0 ? 0.35 : i === 1 ? 0.72 : 0.92;
        x = hp[0] + w * (x - hp[0]);
        y = hp[1] + w * (y - hp[1]);
        z = hp[2] + w * (z - hp[2]);
        if (i === 0 && y > hp[1] - 1.5) y = hp[1] - 1.5;
      } else if (i === LEG_RINGS - 2) {
        const ap = alignedAnklePts[k]!;
        x = x + 0.22 * (ap[0] - x);
        y = y + 0.22 * (ap[1] - y);
        z = z + 0.22 * (ap[2] - z);
      } else if (i === LEG_RINGS - 1) {
        const ap = alignedAnklePts[k]!;
        x = 0.5 * (x + ap[0]);
        y = 0.5 * (y + ap[1]);
        z = 0.5 * (z + ap[2]);
      }
      nextLoop[k] = builder.addVertexXYZ(
        x,
        y,
        z,
        legOwner,
        sampleSketchStation(legPlaces, rf, false),
        legCols[k]! / legC,
      );
      if (i <= 2 || i >= LEG_RINGS - 2) seamVertices.add(nextLoop[k]!);
      if (hipCollarVertices !== undefined && i <= 5) hipCollarVertices.push(nextLoop[k]!);
    }
    builder.stitchLoops(prevLoop, nextLoop);
    prevLoop = nextLoop;
  }
  builder.stitchLoops(prevLoop, alignedAnkleLoop);
  builder.recordBoundary(`ankle${suffix}`, alignedAnkleLoop);
  for (const v of alignedAnkleLoop) seamVertices.add(v);

  const toeData = SKIN_TOES.map((name) => {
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
  const footRing: number[] = spanSkinDigits(builder, forefootLoop, toeData[0]!.center, toeData[4]!.center);
  builder.recordBoundary(`ball${suffix}`, footRing);
  const footDistalStation: number = sampleSketchStation(footPlaces, rFootDistal, false);
  const toeRoots: number[][] = builder.splitRingComb(
    footRing,
    [6, 4, 4, 4, 6],
    4,
    (_bridgeIdx, step, total, topV, botV): IManifoldVertexSample => ({
      pos: mixPoint(builder.getPosition(topV), builder.getPosition(botV), step / total),
      owner: footOwner,
      station: footDistalStation,
      share: 0.5,
    }),
  );
  for (let i: number = 0; i < 5; ++i) {
    const toe = toeData[i]!;
    buildSkinDigit(
      builder,
      toeRoots[i]!,
      toe.sketch,
      toe.nail,
      toe.mirror,
      partIndex.get(`${toe.name}${suffix}`)!,
      partIndex.get(`${toe.name}Nail${suffix}`)!,
      widths.nailOf(`${toe.name}Nail`),
      7,
      seamVertices,
      toe.name,
    );
  }
}
