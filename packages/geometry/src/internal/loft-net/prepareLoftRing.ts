import { decomposeFiniteBinary64 } from "../binary64/binary64Operations/decomposeFiniteBinary64";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";

type Vector = readonly [number, number, number];

/** Squares of the edges of an even triangle over its area. */
const EVEN: number = 4 * Math.sqrt(3);

/**
 * Reusable zero-allocation tangent-plane workspace for repeated vertex moves in
 * {@link untangleLoftFaces}.
 *
 * `probeZero` evaluates energy, gradient and Hessian at `(0, 0)` without
 * allocating a coefficient array when no buffer is yet sized for the ring (so
 * zero-slope vertices allocate zero bytes). When a move continues past `(0, 0)`,
 * `prepare` grows the shared coefficient buffer at most once to the maximum
 * ring degree encountered, and subsequent moves populate it in the same single
 * pass as `probeZero`.
 */
export interface ILoftRingWorkspace {
  readonly probeZero: (
    positions: ArrayLike<number>,
    facing: ArrayLike<number>,
    from: Vector,
    axes: readonly [Vector, Vector],
    sides: ArrayLike<number>,
    round: number,
  ) => Float64Array;
  readonly prepare: () => void;
  readonly sum: (u: number, v: number) => number;
  readonly full: (u: number, v: number) => Float64Array;
}

/** Exact power-of-two factor mapping `maxSpan` into `[1, 2]` when outside `[1e-30, 1e30]`. */
function powerScaleFor(maxSpan: number): number {
  if (!(maxSpan > 0 && maxSpan < Infinity)) return 1;
  if (maxSpan > 1e-30 && maxSpan < 1e30) return 1;
  const exp: number = decomposeFiniteBinary64(maxSpan).exponent + 52;
  const shift: number = Math.max(-500, Math.min(500, -exp));
  return powerOfTwo(shift);
}

/** Create one reusable ring workspace shared across all vertex moves of a solve. */
export function createLoftRingWorkspace(initialFaces: number = 0): ILoftRingWorkspace {
  let coeffs: Float64Array = new Float64Array(8 * initialFaces);
  const out: Float64Array = new Float64Array(6);
  let curPositions: ArrayLike<number> = out;
  let curFacing: ArrayLike<number> = out;
  let curSides: ArrayLike<number> = out;
  let curFaceCount: number = 0;
  let curX: number = 0;
  let curY: number = 0;
  let curZ: number = 0;
  let curSx: number = 1;
  let curSy: number = 0;
  let curSz: number = 0;
  let curTx: number = 0;
  let curTy: number = 1;
  let curTz: number = 0;
  let curRound: number = 0;
  let curScale: number = 1;
  let curRound2: number = 0;
  let prepared: boolean = false;

  function accumulateFaceFull(
    area: number,
    edges: number,
    as: number,
    at2: number,
    ls: number,
    lt: number,
    round2: number,
  ): void {
    const root: number = Math.sqrt(round2 + area * area);
    const held: number =
      area < 0 ? round2 / (2 * (root - area)) : (area + root) / 2;
    const form: number = edges / (EVEN * held);
    out[0]! += form * form;
    const speed: number = root > 0 ? held / root : 1;
    const bend: number = root > 0 ? round2 / (2 * root * root * root) : 0;
    const first: number = speed / held;
    const second: number = bend / held;
    const curve: number = edges * (2 * first * first - second);
    const scale: number = 1 / (EVEN * held);
    const ds: number = scale * (ls - edges * first * as);
    const dt: number = scale * (lt - edges * first * at2);
    out[1]! += 2 * form * ds;
    out[2]! += 2 * form * dt;
    out[3]! += 2 * (ds * ds + form * scale * (4 - 2 * first * ls * as + curve * as * as));
    out[4]! += 2 * (ds * dt + form * scale * (-first * (ls * at2 + lt * as) + curve * as * at2));
    out[5]! += 2 * (dt * dt + form * scale * (4 - 2 * first * lt * at2 + curve * at2 * at2));
  }

  function applyScaleToOut(scale: number): void {
    if (scale === 1) return;
    out[1]! *= scale;
    out[2]! *= scale;
    out[3]! = (out[3]! * scale) * scale;
    out[4]! = (out[4]! * scale) * scale;
    out[5]! = (out[5]! * scale) * scale;
  }

  function runZeroPass(scale: number, writeCoeffs: boolean, computeOut: boolean): number {
    if (computeOut) {
      out[0] = 0;
      out[1] = 0;
      out[2] = 0;
      out[3] = 0;
      out[4] = 0;
      out[5] = 0;
    }
    const sRound: number = scale === 1 ? curRound : (curRound * scale) * scale;
    const round2: number = sRound * sRound;
    curRound2 = round2;
    let maxCoord: number = 0;
    for (let face: number = 0; face < curFaceCount; ++face) {
      const i: number = 2 * face;
      const k: number = 3 * face;
      const b: number = 3 * curSides[i]!;
      const c: number = 3 * curSides[i + 1]!;
      const nx: number = curFacing[k]!;
      const ny: number = curFacing[k + 1]!;
      const nz: number = curFacing[k + 2]!;
      const rawPx: number = curPositions[b]! - curX;
      const rawPy: number = curPositions[b + 1]! - curY;
      const rawPz: number = curPositions[b + 2]! - curZ;
      const rawQx: number = curPositions[c]! - curX;
      const rawQy: number = curPositions[c + 1]! - curY;
      const rawQz: number = curPositions[c + 2]! - curZ;
      if (scale === 1) {
        maxCoord = Math.max(
          maxCoord,
          Math.abs(rawPx),
          Math.abs(rawPy),
          Math.abs(rawPz),
          Math.abs(rawQx),
          Math.abs(rawQy),
          Math.abs(rawQz),
        );
      }
      const px: number = rawPx * scale;
      const py: number = rawPy * scale;
      const pz: number = rawPz * scale;
      const qx: number = rawQx * scale;
      const qy: number = rawQy * scale;
      const qz: number = rawQz * scale;
      const ex: number = px - qx;
      const ey: number = py - qy;
      const ez: number = pz - qz;
      const area0: number =
        nx * (py * qz - pz * qy) +
        ny * (pz * qx - px * qz) +
        nz * (px * qy - py * qx);
      const edges0: number =
        px * px + py * py + pz * pz +
        qx * qx + qy * qy + qz * qz +
        ex * ex + ey * ey + ez * ez;
      const ax: number = ey * nz - ez * ny;
      const ay: number = ez * nx - ex * nz;
      const az: number = ex * ny - ey * nx;
      const lx: number = -2 * (px + qx);
      const ly: number = -2 * (py + qy);
      const lz: number = -2 * (pz + qz);
      const as: number = ax * curSx + ay * curSy + az * curSz;
      const at2: number = ax * curTx + ay * curTy + az * curTz;
      const lS0: number = lx * curSx + ly * curSy + lz * curSz;
      const lT0: number = lx * curTx + ly * curTy + lz * curTz;
      if (writeCoeffs) {
        const o: number = 8 * face;
        coeffs[o] = area0;
        coeffs[o + 1] = as;
        coeffs[o + 2] = at2;
        coeffs[o + 3] = edges0;
        coeffs[o + 4] = lS0;
        coeffs[o + 5] = lT0;
        coeffs[o + 6] = Math.abs(area0);
        coeffs[o + 7] = edges0;
      }
      if (computeOut) {
        accumulateFaceFull(area0, edges0, as, at2, lS0, lT0, round2);
      }
    }
    if (computeOut) applyScaleToOut(scale);
    return maxCoord;
  }

  function bind(
    positions: ArrayLike<number>,
    facing: ArrayLike<number>,
    from: Vector,
    axes: readonly [Vector, Vector],
    sides: ArrayLike<number>,
    round: number,
  ): void {
    curPositions = positions;
    curFacing = facing;
    curSides = sides;
    curFaceCount = sides.length / 2;
    curX = from[0];
    curY = from[1];
    curZ = from[2];
    curSx = axes[0][0];
    curSy = axes[0][1];
    curSz = axes[0][2];
    curTx = axes[1][0];
    curTy = axes[1][1];
    curTz = axes[1][2];
    curRound = round;
    curScale = 1;
    prepared = false;
  }

  function directFace(
    face: number,
    u: number,
    v: number,
  ): readonly [area: number, edges: number, ls: number, lt: number] {
    const atX: number = curX + u * curSx + v * curTx;
    const atY: number = curY + u * curSy + v * curTy;
    const atZ: number = curZ + u * curSz + v * curTz;
    const i: number = 2 * face;
    const k: number = 3 * face;
    const b: number = 3 * curSides[i]!;
    const c: number = 3 * curSides[i + 1]!;
    const nx: number = curFacing[k]!;
    const ny: number = curFacing[k + 1]!;
    const nz: number = curFacing[k + 2]!;
    const px: number = (curPositions[b]! - atX) * curScale;
    const py: number = (curPositions[b + 1]! - atY) * curScale;
    const pz: number = (curPositions[b + 2]! - atZ) * curScale;
    const qx: number = (curPositions[c]! - atX) * curScale;
    const qy: number = (curPositions[c + 1]! - atY) * curScale;
    const qz: number = (curPositions[c + 2]! - atZ) * curScale;
    const ex: number = px - qx;
    const ey: number = py - qy;
    const ez: number = pz - qz;
    const area: number =
      nx * (py * qz - pz * qy) +
      ny * (pz * qx - px * qz) +
      nz * (px * qy - py * qx);
    const edges: number =
      px * px + py * py + pz * pz +
      qx * qx + qy * qy + qz * qz +
      ex * ex + ey * ey + ez * ez;
    const lx: number = -2 * (px + qx);
    const ly: number = -2 * (py + qy);
    const lz: number = -2 * (pz + qz);
    return [
      area,
      edges,
      lx * curSx + ly * curSy + lz * curSz,
      lx * curTx + ly * curTy + lz * curTz,
    ];
  }

  return {
    probeZero(positions, facing, from, axes, sides, round): Float64Array {
      bind(positions, facing, from, axes, sides, round);
      const canWrite: boolean = coeffs.length >= 8 * curFaceCount;
      const maxCoord: number = runZeroPass(1, canWrite, true);
      const roundRef: number =
        curRound > 0 && curRound < Infinity ? Math.sqrt(curRound) : 0;
      const scale: number = powerScaleFor(Math.max(maxCoord, roundRef));
      curScale = scale;
      if (scale !== 1) runZeroPass(scale, canWrite, true);
      prepared = canWrite;
      return out;
    },

    prepare(): void {
      if (prepared) return;
      const need: number = 8 * curFaceCount;
      if (coeffs.length < need) coeffs = new Float64Array(need);
      runZeroPass(curScale, true, false);
      prepared = true;
    },

    sum(u: number, v: number): number {
      let total: number = 0;
      const su: number = u * curScale;
      const sv: number = v * curScale;
      const quad: number = 2 * (su * su + sv * sv);
      for (let face: number = 0; face < curFaceCount; ++face) {
        const o: number = 8 * face;
        const as: number = coeffs[o + 1]!;
        const at2: number = coeffs[o + 2]!;
        const lS0: number = coeffs[o + 4]!;
        const lT0: number = coeffs[o + 5]!;
        let area: number = coeffs[o]! + as * su + at2 * sv;
        let edges: number = coeffs[o + 3]! + lS0 * su + lT0 * sv + quad;
        const edgeScale: number =
          coeffs[o + 7]! + Math.abs(lS0 * su) + Math.abs(lT0 * sv) + quad;
        const areaScale: number =
          coeffs[o + 6]! + Math.abs(as * su) + Math.abs(at2 * sv);
        if (
          edges <= 64 * Number.EPSILON * edgeScale ||
          Math.abs(area) <= 64 * Number.EPSILON * areaScale
        ) {
          const direct = directFace(face, u, v);
          area = direct[0];
          edges = direct[1];
        }
        const root: number = Math.sqrt(curRound2 + area * area);
        const held: number =
          area < 0 ? curRound2 / (2 * (root - area)) : (area + root) / 2;
        const form: number = edges / (EVEN * held);
        total += form * form;
      }
      return total;
    },

    full(u: number, v: number): Float64Array {
      out[0] = 0;
      out[1] = 0;
      out[2] = 0;
      out[3] = 0;
      out[4] = 0;
      out[5] = 0;
      const su: number = u * curScale;
      const sv: number = v * curScale;
      const quad: number = 2 * (su * su + sv * sv);
      const du4: number = 4 * su;
      const dv4: number = 4 * sv;
      for (let face: number = 0; face < curFaceCount; ++face) {
        const o: number = 8 * face;
        const as: number = coeffs[o + 1]!;
        const at2: number = coeffs[o + 2]!;
        const lS0: number = coeffs[o + 4]!;
        const lT0: number = coeffs[o + 5]!;
        let area: number = coeffs[o]! + as * su + at2 * sv;
        let edges: number = coeffs[o + 3]! + lS0 * su + lT0 * sv + quad;
        let ls: number = lS0 + du4;
        let lt: number = lT0 + dv4;
        const edgeScale: number =
          coeffs[o + 7]! + Math.abs(lS0 * su) + Math.abs(lT0 * sv) + quad;
        const areaScale: number =
          coeffs[o + 6]! + Math.abs(as * su) + Math.abs(at2 * sv);
        if (
          edges <= 64 * Number.EPSILON * edgeScale ||
          Math.abs(area) <= 64 * Number.EPSILON * areaScale
        ) {
          const direct = directFace(face, u, v);
          area = direct[0];
          edges = direct[1];
          ls = direct[2];
          lt = direct[3];
        }
        accumulateFaceFull(area, edges, as, at2, ls, lt, curRound2);
      }
      applyScaleToOut(curScale);
      return out;
    },
  };
}

/**
 * Precompute the tangent-plane affine area and quadratic edge-sum invariants of
 * every face in a vertex's ring once, so repeated Newton steps and line-search
 * halvings evaluate `readLoftRing` without re-reading neighbor positions,
 * recomputing opposing edges or cross products, or allocating 3D tuples.
 *
 * For `at = from + u * s + v * t` with orthonormal `(s, t)`:
 * - `area(u, v) = area0 + aS * u + aT * v`
 * - `edges(u, v) = edges0 + lS0 * u + lT0 * v + 2 * (u^2 + v^2)`
 * - `d(edges)/du = lS0 + 4 * u`, `d(edges)/dv = lT0 + 4 * v`
 */
export function prepareLoftRing({
  positions,
  facing,
  from,
  axes,
  sides,
  round,
}: {
  readonly positions: ArrayLike<number>;
  readonly facing: ArrayLike<number>;
  readonly from: Vector;
  readonly axes: readonly [Vector, Vector];
  readonly sides: ArrayLike<number>;
  readonly round: number;
}): {
  readonly sum: (u: number, v: number) => number;
  readonly full: (
    u: number,
    v: number,
  ) => readonly [
    sum: number,
    slope: number,
    aside: number,
    bend: number,
    both: number,
    across: number,
  ];
} {
  const work: ILoftRingWorkspace = createLoftRingWorkspace(sides.length / 2);
  // Pre-sized to `sides.length / 2` so `probeZero` populates coefficients in one pass over `positions`.
  work.probeZero(positions, facing, from, axes, sides, round);
  work.prepare();
  return {
    sum(u: number, v: number): number {
      return work.sum(u, v);
    },
    full(
      u: number,
      v: number,
    ): readonly [number, number, number, number, number, number] {
      const res: Float64Array = work.full(u, v);
      return [res[0]!, res[1]!, res[2]!, res[3]!, res[4]!, res[5]!];
    },
  };
}
