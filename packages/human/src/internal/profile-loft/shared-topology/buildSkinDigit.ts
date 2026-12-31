import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { HumanSkinManifold } from "./HumanSkinManifold";
import type { IPackedSketchSolid } from "./IPackedSketchSolid";
import type { SKIN_FINGERS } from "./SKIN_FINGERS";
import type { SKIN_TOES } from "./SKIN_TOES";
import { alignSkinRing } from "./alignSkinRing";
import { createSolidDistanceHit } from "./createSolidDistanceHit";
import { evalPackedSolidSD } from "./evalPackedSolidSD";
import { findRowByPlace } from "./findRowByPlace";
import { nearestSketchStation } from "./nearestSketchStation";
import { packClosedSketchSolid } from "./packClosedSketchSolid";
import { resolveSketchPlaces } from "./resolveSketchPlaces";
import { sampleSketchInto } from "./sampleSketchInto";
import { sampleSketchStation } from "./sampleSketchStation";
import { skinStationCentre } from "./skinStationCentre";
import { smoothUnionSD } from "./smoothUnionSD";

/**
 * Project the tip of a capped finger or toe toward its nail plate.
 */
export function buildSkinDigit(
  builder: HumanSkinManifold,
  rootLoop: readonly number[],
  digitSketch: IHumanSkinSketch,
  nailSketch: IHumanSkinSketch,
  mirrorX: boolean,
  digitOwner: number,
  nailOwner: number,
  nailJoinWidth: number,
  ringCount: number,
  seamVertices: Set<number>,
  digit: "thumb" | (typeof SKIN_FINGERS)[number] | (typeof SKIN_TOES)[number],
): void {
  const m: number = rootLoop.length;
  const places: readonly number[] = resolveSketchPlaces(digitSketch);
  const rCount: number = digitSketch.rows.length;
  const cCount: number = digitSketch.rows[0]!.length;
  // Start clear of the proximal cap shared with the adjacent web. The
  // thumb has its own aperture and retains its independent base section.
  // Use anatomical stations, independent of the adaptive row count.
  const minStartPlace: number = digit === "thumb" ? 1.15 : 1.45;
  const rBase: number = Math.min(rCount - 3, findRowByPlace(places, minStartPlace));
  const rEnd: number = rCount - 1;

  const rootPts: AutoMovieVector3Tuple[] = rootLoop.map((v) => builder.getPosition(v));
  const colMap: Float64Array = alignSkinRing(digitSketch, rBase, rootPts, mirrorX);

  // Per-column true monotonic exit row so digit roots never fold back into the palm or forefoot!
  const rExit: Float64Array = new Float64Array(m);
  const rMaxSearch: number = Math.min(rEnd - 2, rBase + Math.max(4, Math.round(0.25 * (rEnd - rBase))));
  for (let k: number = 0; k < m; ++k) {
    const rp = rootPts[k]!;
    rExit[k] = nearestSketchStation(
      digitSketch,
      colMap[k]!,
      rp[0],
      rp[1],
      rp[2],
      rBase,
      rMaxSearch,
      mirrorX,
    );
  }

  // Pack the true 3D nail solid for exact smooth-union projection on the dorsal distal phalanx.
  const nailSolid: IPackedSketchSolid = packClosedSketchSolid(nailSketch, mirrorX, nailOwner);
  const hitBuf = createSolidDistanceHit();
  const ptBuf: Float64Array = new Float64Array(3);
  const kNail: number = Math.max(0.25, nailJoinWidth);

  let prevLoop: readonly number[] = rootLoop;
  for (let i: number = 0; i < ringCount; ++i) {
    const t: number = (i + 1) / ringCount;
    const uniformR: number = rBase + t * (rEnd - rBase);
    const ringCenter: AutoMovieVector3Tuple = skinStationCentre(digitSketch, uniformR, mirrorX);
    const inNailSpan: boolean = t >= 0.62 && t <= 0.98;
    const nextLoop: number[] = new Array<number>(m);

    for (let k: number = 0; k < m; ++k) {
      // Strictly monotonic row mapping from per-column exit row to tip (guarantees dr/dt > 0, zero foldback!).
      const localStart: number = rExit[k]!;
      const rf: number = localStart + t * (rEnd - localStart);
      sampleSketchInto(digitSketch, rf, colMap[k]!, mirrorX, ptBuf, 0);
      let x: number = ptBuf[0]!;
      let y: number = ptBuf[1]!;
      let z: number = ptBuf[2]!;
      if (i === 0) {
        const rp = rootPts[k]!;
        x = rp[0] + 0.55 * (x - rp[0]);
        y = rp[1] + 0.55 * (y - rp[1]);
        z = rp[2] + 0.55 * (z - rp[2]);
      }
      // The hallux is wider and its joint lies behind the second toe.
      // Ease its lateral wall away from the common web until the first
      // phalanx clears the adjacent root. Keep the medial outline intact.
      if (digit === "bigtoe" && i < 3) {
        const lateral: number = x - rootPts[k]![0];
        if (mirrorX ? lateral < 0 : lateral > 0) {
          const u: number = (i + 1) / 4;
          x -= lateral * (1 - u) * (1 - u) * (1 + 2 * u);
        }
      }
      let owner: number = digitOwner;
      let outStation: number = sampleSketchStation(places, rf, false);
      let outShare: number = colMap[k]! / cCount;

      const nailPad: number = kNail + 4;
      if (
        inNailSpan &&
        x >= nailSolid.x0 - nailPad &&
        x <= nailSolid.x1 + nailPad &&
        y >= nailSolid.y0 - nailPad &&
        y <= nailSolid.y1 + nailPad &&
        z >= nailSolid.z0 - nailPad &&
        z <= nailSolid.z1 + nailPad
      ) {
        const rx: number = x - ringCenter[0];
        const ry: number = y - ringCenter[1];
        const rz: number = z - ringCenter[2];
        const rLen: number = AutoMovieGeometryMath.hypot(rx, ry, rz) || 1;
        const rnx: number = rx / rLen;
        const rny: number = ry / rLen;
        const rnz: number = rz / rLen;

        // Exact 3D smooth-union of digit + nailSolid along radial/surface normal (no point-collapse!).
        const bx: number = x;
        const by: number = y;
        const bz: number = z;
        let qx: number = bx;
        let qy: number = by;
        let qz: number = bz;
        let nailHit: boolean = false;
        let nSt: number = 0;
        let nSh: number = 0;
        for (let iter: number = 0; iter < 3; ++iter) {
          const dDigit: number = (qx - bx) * rnx + (qy - by) * rny + (qz - bz) * rnz;
          if (!evalPackedSolidSD(nailSolid, qx, qy, qz, kNail + 6, hitBuf)) break;
          const dNail: number = hitBuf.sd;
          const fVal: number = smoothUnionSD(dDigit, dNail, kNail);
          if (dNail <= dDigit + 0.35 * kNail) {
            nailHit = true;
            nSt = hitBuf.station;
            nSh = hitBuf.share;
          }
          if (Math.abs(fVal) <= 0.02) break;
          const gx: number = 0.7 * rnx + 0.3 * hitBuf.nx;
          const gy: number = 0.7 * rny + 0.3 * hitBuf.ny;
          const gz: number = 0.7 * rnz + 0.3 * hitBuf.nz;
          const gLen: number = AutoMovieGeometryMath.hypot(gx, gy, gz) || 1;
          const step: number = Math.max(-1.5, Math.min(2.5, -fVal * 0.9));
          qx += (gx / gLen) * step;
          qy += (gy / gLen) * step;
          qz += (gz / gLen) * step;
          const proj: number = (qx - bx) * rnx + (qy - by) * rny + (qz - bz) * rnz;
          if (proj < 0) {
            qx -= proj * rnx;
            qy -= proj * rny;
            qz -= proj * rnz;
            break;
          }
        }
        const lift: number = (qx - bx) * rnx + (qy - by) * rny + (qz - bz) * rnz;
        if (lift > 0.04 && nailHit) {
          x = qx;
          y = qy;
          z = qz;
          owner = nailOwner;
          outStation = nSt;
          outShare = nSh;
        }
      }

      nextLoop[k] = builder.addVertexXYZ(x, y, z, owner, outStation, outShare);
      if (i === 0) seamVertices.add(nextLoop[k]!);
    }
    builder.stitchLoops(prevLoop, nextLoop);
    prevLoop = nextLoop;
  }

  const tipPos: AutoMovieVector3Tuple = digitSketch.end
    ? [mirrorX ? -digitSketch.end[0] : digitSketch.end[0], digitSketch.end[1], digitSketch.end[2]]
    : skinStationCentre(digitSketch, rEnd, mirrorX);
  const tipApex: number = builder.addVertex({
    pos: tipPos,
    owner: digitOwner,
    station: places[places.length - 1] ?? rEnd,
    share: 0,
  });
  builder.capLoop(prevLoop, tipApex);
}
