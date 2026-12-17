import { sameHumanArmFitInput } from "../arm-targeting/sameHumanArmFitInput";
import type { SwivelFitSnapshot } from "./SwivelFitSnapshot";

/**
 * Compare two immutable swivel-fit snapshots in root-local coordinates.
 */
export function sameSwivelFitSnapshot(
  a: SwivelFitSnapshot,
  b: SwivelFitSnapshot | undefined,
): boolean {
  if (b === undefined || a.kind !== b.kind) return false;
  if (a.kind === "fallback")
    return sameHumanArmFitInput(
      a.raw,
      (b as Extract<SwivelFitSnapshot, { kind: "fallback" }>).raw,
    );
  const other = b as Extract<SwivelFitSnapshot, { kind: "local" }>;
  if (!Object.is(a.compression, other.compression)) return false;
  if (
    !sameTuples(a.jointKeys, a.jointValues, other.jointKeys, other.jointValues)
  )
    return false;
  for (let i: number = 0; i < a.limbs.length; ++i) {
    const la = a.limbs[i];
    const lb = other.limbs[i];
    if (la === undefined || lb === undefined) {
      if (la !== lb) return false;
      continue;
    }
    if (
      la.on !== lb.on ||
      la.planted !== lb.planted ||
      la.reach !== lb.reach ||
      la.elbow !== lb.elbow ||
      la.bendPlaced !== lb.bendPlaced ||
      la.touch !== lb.touch ||
      !Object.is(la.clearance, lb.clearance) ||
      la.hasRotation !== lb.hasRotation ||
      la.hasContact !== lb.hasContact
    )
      return false;
    if (
      Math.abs(la.px - lb.px) > POS_EPS ||
      Math.abs(la.py - lb.py) > POS_EPS ||
      Math.abs(la.pz - lb.pz) > POS_EPS ||
      Math.abs(la.bx - lb.bx) > POS_EPS ||
      Math.abs(la.by - lb.by) > POS_EPS ||
      Math.abs(la.bz - lb.bz) > POS_EPS
    )
      return false;
    if (
      la.hasRotation &&
      (Math.abs(la.rx - lb.rx) > ROT_EPS ||
        Math.abs(la.ry - lb.ry) > ROT_EPS ||
        Math.abs(la.rz - lb.rz) > ROT_EPS ||
        Math.abs(la.rw - lb.rw) > ROT_EPS)
    )
      return false;
    if (
      la.hasContact &&
      (Math.abs(la.cx - lb.cx) > POS_EPS ||
        Math.abs(la.cy - lb.cy) > POS_EPS ||
        Math.abs(la.cz - lb.cz) > POS_EPS)
    )
      return false;
    if (la.restsOwn === undefined || lb.restsOwn === undefined) {
      if (la.restsOwn !== lb.restsOwn) return false;
    } else if (
      la.restsOwn.length !== lb.restsOwn.length ||
      la.restsOwn.some((bone, k): boolean => bone !== lb.restsOwn![k])
    )
      return false;
  }
  return true;
}
const POS_EPS: number = 1e-5;
const ROT_EPS: number = 1e-4;

const DEG_EPS: number = 1e-5;

function sameTuples(
  keysA: readonly string[],
  valsA: Float64Array,
  keysB: readonly string[],
  valsB: Float64Array,
): boolean {
  const n: number = keysA.length;
  if (n !== keysB.length) return false;
  for (let i: number = 0; i < n; ++i) {
    if (keysA[i] !== keysB[i]) return false;
    const base: number = i * 3;
    const a0: number = valsA[base]!;
    const b0: number = valsB[base]!;
    if (Number.isNaN(a0) || Number.isNaN(b0)) {
      if (!(Number.isNaN(a0) && Number.isNaN(b0))) return false;
      continue;
    }
    if (
      Math.abs(a0 - b0) > DEG_EPS ||
      Math.abs(valsA[base + 1]! - valsB[base + 1]!) > DEG_EPS ||
      Math.abs(valsA[base + 2]! - valsB[base + 2]!) > DEG_EPS
    )
      return false;
  }
  return true;
}
