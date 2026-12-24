import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import type { IHumanRigidMotion } from "../face-units/IHumanRigidMotion";
import type { IHumanHarmonicField } from "./IHumanHarmonicField";
import type { IHumanJawRig } from "./IHumanJawRig";
import type { IHumanJawTargetInput } from "./IHumanJawTargetInput";
import type { IHumanJawTargetShape } from "./IHumanJawTargetShape";
import type { IHumanJawTargets } from "./IHumanJawTargets";
import type { IHumanOralTransfer } from "./IHumanOralTransfer";
import { closeHumanBilabialRim } from "./closeHumanBilabialRim";
import { prepareHumanLipCompression } from "./prepareHumanLipCompression";
import { prepareHumanLipOpening } from "./prepareHumanLipOpening";
import { prepareHumanMandibularClearance } from "./prepareHumanMandibularClearance";
import { prepareHumanOralTransfer } from "./prepareHumanOralTransfer";
import { subtractHumanJawCorrective } from "./subtractHumanJawCorrective";

/**
 * The skin targets of the ARKit jaw channels: what the jaw's turn about its
 * joint leaves of each channel's motion on the face.
 *
 * A channel turns the jaw joint (`IAutoMovieModel.expressionJoints`), and the
 * skin blends that turn by each vertex's jaw weight `w`. The face should move
 * instead as the mandible moves, its turn and its slide blended the same way,
 * plus the soft tissue `S`, what MakeHuman's target of the channel moves
 * beyond its own jaw's motion:
 *
 * `P(v) = B(M, w)(v) + S(v)`, `S(v) = T(v) - (B(H, w)(v) - v)`
 *
 * for the jaw rig's motion `M`, MakeHuman's jaw motion `H` fitted on HM08's
 * lower teeth (`fitHumanFaceUnitJaw`), the shift `T` carried from HM08
 * (`faceunits01`, `carryHumanFaceUnits`) and the skin's blend `B` of a motion
 * with the identity: the dual quaternion blend, or the linear one.
 *
 * For opening, the free edges follow this person's incisor travel
 * (`prepareHumanLipOpening`). A donor lip's full shift need not fit the
 * recipient's vestibule. The lining has no HM08 shift of its own, so
 * the soft component is read on the carried skin
 * only. Every channel on the indexed mouth uses one tissue transfer.
 * Speech and opening carry the whole lip through its central and
 * corner controls. The free lining extends the resulting boundary motion
 * with the same harmonic operator as its jaw shares. The mucosa bound to
 * the bone has none, so it rides the jaw as the lower teeth do: the gums and
 * the floor's lining on the mandible, the palate's on the maxilla (Gray 1918,
 * XI.2a; `prepareHumanMouthLiningBinding`).
 *
 * A target shift `d` added before the skin turns by the blend's linear part
 * `L`, so the target stores `d = L^-1 (P(v) - B(J, w)(v))` for the joint's
 * turn `J`, which reproduces `P` at the channel's full weight, and the normal
 * delta `L^-1 n(P) - n` for the normal `n(P)` of the surface `P` makes, which
 * the skinning turns back into it. Pose space deformation stores a corrective
 * so, in the rest pose, by the inverse of the skinning (Lewis, Cordner and
 * Fong 2000).
 *
 * `jawOpen` slides nothing past its turn about the joint, and its target is
 * the corrective `jaw_open_corrective`, driven linearly by the jaw's flexion
 * through the channel's flexion to the flexion limit, so a pose's jaw and the
 * channel's open the same face. `jawLeft`, `jawRight` and `jawForward` keep
 * their channel's name.
 *
 * An unregistered viseme uses the fitted donor motion, `M = H`. A registered
 * jaw keeps the donor's soft component and follows its own opening arc
 * (`deriveHumanVisemeJaws`). After compression against the dental envelope, the soft tissues
 * share a displacement field through their thickness (`prepareHumanOralTransfer`).
 * A direct shape has zero rigid displacement and uses the same material
 * neighbours as the jaw. Each viseme keeps its name. The turn also drives the opening
 * corrective. Each channel other than jawOpen therefore stores the difference
 * from the opening at its flexion, for positions and normals alike.
 *
 * References: J. P. Lewis, M. Cordner and N. Fong, "Pose space deformation: a
 * unified approach to shape interpolation and skeleton-driven deformation",
 * SIGGRAPH 2000, doi:10.1145/344779.344862; L. Kavan et al., "Geometric
 * skinning with approximate dual quaternion blending", ACM TOG 27(4), 2008.
 *
 * @param input The jaw, the skin's blend, rest positions and jaw weights, the
 *   carried targets, HM08's jaw motions by channel, the lining's vertices and
 *   its followers of the rims, and the target storer
 *   (`prepareHumanSkinTargetShape`).
 * @returns Direct face shapes in donor order and separate articulation targets.
 */
export function prepareHumanJawTargets(
  input: IHumanJawTargetInput,
): IHumanJawTargets {
  /** Read vertex `v` of `positions` into `out`. */
  function read(positions: ArrayLike<number>, v: number, out: number[]): void {
    out[0] = positions[3 * v]!;
    out[1] = positions[3 * v + 1]!;
    out[2] = positions[3 * v + 2]!;
  }

  /**
   * MPFB2 drops shifts below `SIGNIFICANT_SHIFT_MINIMUM`, 0.0001 HM08 units,
   * 1e-5 m (mpfb2 d9648f3, `src/mpfb/services/faceservice.py`).
   */
  const SIGNIFICANT_SHIFT: number = 1e-5;

  /** The motion turning by `q` about `pivot`. */
  function about(
    q: AutoMovieQuaternionTuple,
    pivot: readonly number[],
  ): IHumanRigidMotion {
    const turned: number[] = rotate(q, pivot);
    return {
      rotation: q,
      translation: [
        pivot[0]! - turned[0]!,
        pivot[1]! - turned[1]!,
        pivot[2]! - turned[2]!,
      ],
    };
  }

  interface IBlend {
    apply: (point: readonly number[], out: number[]) => void;
    solve: (vector: readonly number[], out: number[]) => void;
  }

  interface IBlendTable {
    atWeight: (weight: number) => IBlend;
    atSlot: (slot: number, weight: number) => IBlend;
    applySlot: (
      slot: number,
      weight: number,
      px: number,
      py: number,
      pz: number,
      out: number[],
    ) => void;
    solveSlot: (
      slot: number,
      weight: number,
      vx: number,
      vy: number,
      vz: number,
      out: number[],
    ) => void;
  }

  const IDENTITY_BLEND: IBlend = {
    apply: (point: readonly number[], out: number[]): void => {
      out[0] = point[0]!;
      out[1] = point[1]!;
      out[2] = point[2]!;
    },
    solve: (vector: readonly number[], out: number[]): void => {
      out[0] = vector[0]!;
      out[1] = vector[1]!;
      out[2] = vector[2]!;
    },
  };

  function buildWeightSlots(weights: Float64Array): {
    slotOf: Int32Array;
    count: number;
  } {
    const slotOf: Int32Array = new Int32Array(weights.length);
    const ids: Map<number, number> = new Map([[0, 0]]);
    for (let v: number = 0; v < weights.length; ++v) {
      const w: number = weights[v]!;
      if (w === 0) continue;
      let id: number | undefined = ids.get(w);
      if (id === undefined) {
        id = ids.size;
        ids.set(w, id);
      }
      slotOf[v] = id;
    }
    return { slotOf, count: ids.size };
  }

  /**
   * A motion blended with the identity at weight `w`, as the engine skins a
   * vertex whose other joints stay still: the dual quaternion linear blend
   * normalized by its real part, or the linear blend of the two maps. `solve`
   * applies the inverse of the blend's linear part.
   */
  function prepareBlend(
    motion: IHumanRigidMotion,
    method: "linear" | "dual-quaternion",
    slotCount: number,
  ): IBlendTable {
    const cache: Map<number, IBlend> = new Map([[0, IDENTITY_BLEND]]);
    const slotCache: (IBlend | undefined)[] = new Array<IBlend | undefined>(
      slotCount,
    );
    slotCache[0] = IDENTITY_BLEND;
    // The engine aligns each joint's quaternion with the vertex's heaviest
    // joint's; the identity's is (0, 0, 0, 1).
    const sign: number = motion.rotation[3] < 0 ? -1 : 1;
    const qx: number = sign * motion.rotation[0];
    const qy: number = sign * motion.rotation[1];
    const qz: number = sign * motion.rotation[2];
    const qw: number = sign * motion.rotation[3];
    const tx: number = motion.translation[0];
    const ty: number = motion.translation[1];
    const tz: number = motion.translation[2];
    let build: (weight: number) => IBlend;
    if (method === "dual-quaternion") {
      // The dual part of x -> R x + t is (t, 0) q / 2.
      const dx: number = 0.5 * (tx * qw + ty * qz - tz * qy);
      const dy: number = 0.5 * (-tx * qz + ty * qw + tz * qx);
      const dz: number = 0.5 * (tx * qy - ty * qx + tz * qw);
      const dw: number = 0.5 * (-tx * qx - ty * qy - tz * qz);
      build = (w: number): IBlend => {
        const rx0: number = w * qx;
        const ry0: number = w * qy;
        const rz0: number = w * qz;
        const rw0: number = 1 - w + w * qw;
        const length: number = Math.hypot(rx0, ry0, rz0, rw0);
        const rx: number = rx0 / length;
        const ry: number = ry0 / length;
        const rz: number = rz0 / length;
        const rw: number = rw0 / length;
        const ex: number = (w * dx) / length;
        const ey: number = (w * dy) / length;
        const ez: number = (w * dz) / length;
        const ew: number = (w * dw) / length;
        // translation = 2 (rw d - dw r + r x d), as the engine's blend reads it.
        const s0: number = 2 * (rw * ex - ew * rx + (ry * ez - rz * ey));
        const s1: number = 2 * (rw * ey - ew * ry + (rz * ex - rx * ez));
        const s2: number = 2 * (rw * ez - ew * rz + (rx * ey - ry * ex));
        const irx: number = -rx;
        const iry: number = -ry;
        const irz: number = -rz;
        return {
          apply: (point: readonly number[], out: number[]): void => {
            const px: number = point[0]!;
            const py: number = point[1]!;
            const pz: number = point[2]!;
            const t0: number = 2 * (ry * pz - rz * py);
            const t1: number = 2 * (rz * px - rx * pz);
            const t2: number = 2 * (rx * py - ry * px);
            out[0] = px + rw * t0 + (ry * t2 - rz * t1) + s0;
            out[1] = py + rw * t1 + (rz * t0 - rx * t2) + s1;
            out[2] = pz + rw * t2 + (rx * t1 - ry * t0) + s2;
          },
          solve: (vector: readonly number[], out: number[]): void => {
            const vx: number = vector[0]!;
            const vy: number = vector[1]!;
            const vz: number = vector[2]!;
            const t0: number = 2 * (iry * vz - irz * vy);
            const t1: number = 2 * (irz * vx - irx * vz);
            const t2: number = 2 * (irx * vy - iry * vx);
            out[0] = vx + rw * t0 + (iry * t2 - irz * t1);
            out[1] = vy + rw * t1 + (irz * t0 - irx * t2);
            out[2] = vz + rw * t2 + (irx * t1 - iry * t0);
          },
        };
      };
    } else {
      // (1 - w) x + w (R x + t), whose linear part is (1 - w) I + w R.
      const r0: number = 1 - 2 * (qy * qy + qz * qz);
      const r1: number = 2 * (qx * qy - qz * qw);
      const r2: number = 2 * (qx * qz + qy * qw);
      const r3: number = 2 * (qx * qy + qz * qw);
      const r4: number = 1 - 2 * (qx * qx + qz * qz);
      const r5: number = 2 * (qy * qz - qx * qw);
      const r6: number = 2 * (qx * qz - qy * qw);
      const r7: number = 2 * (qy * qz + qx * qw);
      const r8: number = 1 - 2 * (qx * qx + qy * qy);
      build = (w: number): IBlend => {
        const oneMinusW: number = 1 - w;
        const m0: number = w * r0 + oneMinusW;
        const m1: number = w * r1;
        const m2: number = w * r2;
        const m3: number = w * r3;
        const m4: number = w * r4 + oneMinusW;
        const m5: number = w * r5;
        const m6: number = w * r6;
        const m7: number = w * r7;
        const m8: number = w * r8 + oneMinusW;
        const sh0: number = w * tx;
        const sh1: number = w * ty;
        const sh2: number = w * tz;
        let hasInverse: boolean = false;
        let i0: number = 0;
        let i1: number = 0;
        let i2: number = 0;
        let i3: number = 0;
        let i4: number = 0;
        let i5: number = 0;
        let i6: number = 0;
        let i7: number = 0;
        let i8: number = 0;
        function ensureInverse(): void {
          if (hasInverse) return;
          const a0: number = m4 * m8 - m5 * m7;
          const a1: number = m2 * m7 - m1 * m8;
          const a2: number = m1 * m5 - m2 * m4;
          const a3: number = m5 * m6 - m3 * m8;
          const a4: number = m0 * m8 - m2 * m6;
          const a5: number = m2 * m3 - m0 * m5;
          const a6: number = m3 * m7 - m4 * m6;
          const a7: number = m1 * m6 - m0 * m7;
          const a8: number = m0 * m4 - m1 * m3;
          const det: number = m0 * a0 + m1 * a3 + m2 * a6;
          i0 = a0 / det;
          i1 = a1 / det;
          i2 = a2 / det;
          i3 = a3 / det;
          i4 = a4 / det;
          i5 = a5 / det;
          i6 = a6 / det;
          i7 = a7 / det;
          i8 = a8 / det;
          hasInverse = true;
        }
        return {
          apply: (point: readonly number[], out: number[]): void => {
            const px: number = point[0]!;
            const py: number = point[1]!;
            const pz: number = point[2]!;
            out[0] = m0 * px + m1 * py + m2 * pz + sh0;
            out[1] = m3 * px + m4 * py + m5 * pz + sh1;
            out[2] = m6 * px + m7 * py + m8 * pz + sh2;
          },
          solve: (vector: readonly number[], out: number[]): void => {
            ensureInverse();
            const x: number = vector[0]!;
            const y: number = vector[1]!;
            const z: number = vector[2]!;
            out[0] = i0 * x + i1 * y + i2 * z;
            out[1] = i3 * x + i4 * y + i5 * z;
            out[2] = i6 * x + i7 * y + i8 * z;
          },
        };
      };
    }
    function atWeight(weight: number): IBlend {
      let value: IBlend | undefined = cache.get(weight);
      if (value === undefined) {
        value = build(weight);
        cache.set(weight, value);
      }
      return value;
    }
    function atSlot(slot: number, weight: number): IBlend {
      if (slot < slotCache.length) {
        let value: IBlend | undefined = slotCache[slot];
        if (value === undefined) {
          value = atWeight(weight);
          slotCache[slot] = value;
        }
        return value;
      }
      return atWeight(weight);
    }
    const isLinear: boolean = method !== "dual-quaternion";
    const linFwd: Float64Array | null = isLinear
      ? new Float64Array(slotCount * 12)
      : null;
    const linInv: Float64Array | null = isLinear
      ? new Float64Array(slotCount * 9)
      : null;
    const linState: Uint8Array | null = isLinear
      ? new Uint8Array(slotCount)
      : null;
    let linR0: number = 0;
    let linR1: number = 0;
    let linR2: number = 0;
    let linR3: number = 0;
    let linR4: number = 0;
    let linR5: number = 0;
    let linR6: number = 0;
    let linR7: number = 0;
    let linR8: number = 0;
    if (isLinear) {
      linR0 = 1 - 2 * (qy * qy + qz * qz);
      linR1 = 2 * (qx * qy - qz * qw);
      linR2 = 2 * (qx * qz + qy * qw);
      linR3 = 2 * (qx * qy + qz * qw);
      linR4 = 1 - 2 * (qx * qx + qz * qz);
      linR5 = 2 * (qy * qz - qx * qw);
      linR6 = 2 * (qx * qz - qy * qw);
      linR7 = 2 * (qy * qz + qx * qw);
      linR8 = 1 - 2 * (qx * qx + qy * qy);
    }
    function ensureLinFwd(slot: number, w: number): number {
      const fOff: number = slot * 12;
      if (linState![slot] === 0) {
        const oneMinusW: number = 1 - w;
        linFwd![fOff] = w * linR0 + oneMinusW;
        linFwd![fOff + 1] = w * linR1;
        linFwd![fOff + 2] = w * linR2;
        linFwd![fOff + 3] = w * linR3;
        linFwd![fOff + 4] = w * linR4 + oneMinusW;
        linFwd![fOff + 5] = w * linR5;
        linFwd![fOff + 6] = w * linR6;
        linFwd![fOff + 7] = w * linR7;
        linFwd![fOff + 8] = w * linR8 + oneMinusW;
        linFwd![fOff + 9] = w * tx;
        linFwd![fOff + 10] = w * ty;
        linFwd![fOff + 11] = w * tz;
        linState![slot] = 1;
      }
      return fOff;
    }
    function ensureLinInv(slot: number, w: number): number {
      const iOff: number = slot * 9;
      if (linState![slot]! < 2) {
        const fOff: number = ensureLinFwd(slot, w);
        const m0: number = linFwd![fOff]!;
        const m1: number = linFwd![fOff + 1]!;
        const m2: number = linFwd![fOff + 2]!;
        const m3: number = linFwd![fOff + 3]!;
        const m4: number = linFwd![fOff + 4]!;
        const m5: number = linFwd![fOff + 5]!;
        const m6: number = linFwd![fOff + 6]!;
        const m7: number = linFwd![fOff + 7]!;
        const m8: number = linFwd![fOff + 8]!;
        const a0: number = m4 * m8 - m5 * m7;
        const a1: number = m2 * m7 - m1 * m8;
        const a2: number = m1 * m5 - m2 * m4;
        const a3: number = m5 * m6 - m3 * m8;
        const a4: number = m0 * m8 - m2 * m6;
        const a5: number = m2 * m3 - m0 * m5;
        const a6: number = m3 * m7 - m4 * m6;
        const a7: number = m1 * m6 - m0 * m7;
        const a8: number = m0 * m4 - m1 * m3;
        const det: number = m0 * a0 + m1 * a3 + m2 * a6;
        linInv![iOff] = a0 / det;
        linInv![iOff + 1] = a1 / det;
        linInv![iOff + 2] = a2 / det;
        linInv![iOff + 3] = a3 / det;
        linInv![iOff + 4] = a4 / det;
        linInv![iOff + 5] = a5 / det;
        linInv![iOff + 6] = a6 / det;
        linInv![iOff + 7] = a7 / det;
        linInv![iOff + 8] = a8 / det;
        linState![slot] = 2;
      }
      return iOff;
    }
    const scratchPt: number[] = [0, 0, 0];
    function applySlot(
      slot: number,
      weight: number,
      px: number,
      py: number,
      pz: number,
      out: number[],
    ): void {
      if (isLinear && slot < slotCount) {
        const fOff: number = ensureLinFwd(slot, weight);
        out[0] =
          linFwd![fOff]! * px +
          linFwd![fOff + 1]! * py +
          linFwd![fOff + 2]! * pz +
          linFwd![fOff + 9]!;
        out[1] =
          linFwd![fOff + 3]! * px +
          linFwd![fOff + 4]! * py +
          linFwd![fOff + 5]! * pz +
          linFwd![fOff + 10]!;
        out[2] =
          linFwd![fOff + 6]! * px +
          linFwd![fOff + 7]! * py +
          linFwd![fOff + 8]! * pz +
          linFwd![fOff + 11]!;
        return;
      }
      scratchPt[0] = px;
      scratchPt[1] = py;
      scratchPt[2] = pz;
      atSlot(slot, weight).apply(scratchPt, out);
    }
    function solveSlot(
      slot: number,
      weight: number,
      vx: number,
      vy: number,
      vz: number,
      out: number[],
    ): void {
      if (isLinear && slot < slotCount) {
        const iOff: number = ensureLinInv(slot, weight);
        out[0] =
          linInv![iOff]! * vx +
          linInv![iOff + 1]! * vy +
          linInv![iOff + 2]! * vz;
        out[1] =
          linInv![iOff + 3]! * vx +
          linInv![iOff + 4]! * vy +
          linInv![iOff + 5]! * vz;
        out[2] =
          linInv![iOff + 6]! * vx +
          linInv![iOff + 7]! * vy +
          linInv![iOff + 8]! * vz;
        return;
      }
      scratchPt[0] = vx;
      scratchPt[1] = vy;
      scratchPt[2] = vz;
      atSlot(slot, weight).solve(scratchPt, out);
    }
    return { atWeight, atSlot, applySlot, solveSlot };
  }

  /** Turn a vector by a unit quaternion `[x, y, z, w]` into `out` without allocating. */
  function rotateInto(
    q: AutoMovieQuaternionTuple,
    p: readonly number[],
    out: number[],
  ): void {
    const x: number = q[0];
    const y: number = q[1];
    const z: number = q[2];
    const w: number = q[3];
    const px: number = p[0]!;
    const py: number = p[1]!;
    const pz: number = p[2]!;
    const tx: number = 2 * (y * pz - z * py);
    const ty: number = 2 * (z * px - x * pz);
    const tz: number = 2 * (x * py - y * px);
    out[0] = px + w * tx + (y * tz - z * ty);
    out[1] = py + w * ty + (z * tx - x * tz);
    out[2] = pz + w * tz + (x * ty - y * tx);
  }

  /** Turn a vector by a unit quaternion `[x, y, z, w]`. */
  function rotate(
    q: AutoMovieQuaternionTuple,
    p: readonly number[],
  ): number[] {
    const out: number[] = [0, 0, 0];
    rotateInto(q, p, out);
    return out;
  }

  const { jaw, positions, jawWeights, followers, onSubStage, harmonicProfile }: typeof input = input;
  const track: boolean = onSubStage !== undefined;
  const tArticulation: number = track ? performance.now() : 0;
  const artBaseSolves: number = harmonicProfile?.solves ?? 0;
  const artBaseIters: number = harmonicProfile?.iterations ?? 0;
  let oralTransferApplies: number = 0;
  let shapeCalls: number = 0;
  const rest: ArrayLike<number> = input.restPositions ?? positions;
  const { liningField, rimSides, lipSides, mouth, lipContact }: typeof input = input;
  const { redistributeJaw }: typeof input = input;
  let bound: Float64Array = jawWeights;
  const jawWeightSlots: { slotOf: Int32Array; count: number } =
    buildWeightSlots(jawWeights);
  const jawSlotOf: Int32Array = jawWeightSlots.slotOf;
  const jawSlotCount: number = jawWeightSlots.count;
  let boundSlotOf: Int32Array = jawSlotOf;
  let boundSlotCount: number = jawSlotCount;
  const vertexCount: number = positions.length / 3;
  const shift: Float64Array = new Float64Array(3 * vertexCount);
  const carried: Float64Array = new Float64Array(3 * vertexCount);
  const soft: Float64Array = new Float64Array(3 * vertexCount);
  const movedBuf: Int32Array = new Int32Array(vertexCount);
  const lining: Uint8Array = new Uint8Array(vertexCount);
  for (const v of input.lining) lining[v] = 1;

  // The jaw, lining and lip paths each contribute their own support.
  // A channel can move additional vertices through its carried target.
  const weighed: number[] = [];
  const support: Uint8Array = new Uint8Array(vertexCount);
  for (let v: number = 0; v < vertexCount; ++v)
    if (jawWeights[v]! > 0) {
      support[v] = 1;
      weighed.push(v);
    }
  function include(v: number, role: number = 1): void {
    if (support[v] === 0) {
      support[v] = role;
      weighed.push(v);
    }
  }
  if (followers) for (const v of followers.vertices) include(v);
  if (liningField) {
    for (const v of liningField.vertices) include(v);
    for (const [v, host] of liningField.crease) {
      include(v);
      include(host);
    }
  }

  // A lip path can include fixed vertices. Without an indexed oral
  // field a lateral jaw motion has no reason to visit those extra rows.
  const common: number = weighed.length;
  const oralOnly: number = 2;
  function includeLip(v: number): void {
    include(v, oralOnly);
  }

  const pivot: readonly number[] = jaw.pivot;
  const open: IHumanJawRig.IMotion | undefined = jaw.channels.find(
    (c: IHumanJawRig.IMotion): boolean => c.channel === "jawOpen",
  );
  const targets: IAutoMovieMeshMorphTarget[] = [];
  let compression: ReturnType<typeof prepareHumanLipCompression> | undefined;
  let clearance: ReturnType<typeof prepareHumanMandibularClearance> | undefined;
  const point: number[] = [0, 0, 0];
  const joint: number[] = [0, 0, 0];
  const mh: number[] = [0, 0, 0];
  const hm: number[] = [0, 0, 0];
  let opening: IHumanJawTargetShape | undefined;
  let paths: ReturnType<typeof prepareHumanLipOpening> | null | undefined;
  let transfer: IHumanOralTransfer | null = null;
  const coupled: boolean = mouth !== undefined && input.indices !== undefined &&
    input.lining.length > 0 && open !== undefined;

  // The same set of bone-bound lining vertices controls the wall distance
  // and the material transfer. A free vertex never contributes to the wall.
  let attached: Uint8Array | undefined;
  function wall(): Uint8Array {
    if (attached) return attached;
    attached = lining.slice();
    if (liningField) {
      for (const v of liningField.vertices) attached[v] = 0;
      for (const v of liningField.crease.keys()) attached[v] = 0;
    } else if (followers) for (const v of followers.vertices) attached[v] = 0;
    return attached;
  }

  /** Prepare each wall only when a relative tissue motion reaches it. */
  function prepareWalls(): void {
    if (!mouth || compression) return;
    compression = prepareHumanLipCompression(mouth, positions);
    if (input.indices && input.lining.length)
      clearance = prepareHumanMandibularClearance(
        mouth, positions, input.indices, wall(), jawWeights,
      );
  }

  // Pre-extract lining crease pairs and harmonic boundary edges once so every
  // channel extension runs over flat typed arrays with zero closure overhead.
  const creaseCount: number = liningField?.crease.size ?? 0;
  const creaseV3: Int32Array = new Int32Array(creaseCount);
  const creaseH3: Int32Array = new Int32Array(creaseCount);
  if (liningField !== undefined && liningField !== null) {
    let ci: number = 0;
    for (const [v, host] of liningField.crease) {
      creaseV3[ci] = 3 * v;
      creaseH3[ci] = 3 * host;
      ++ci;
    }
  }
  let liningBoundRow: Int32Array | null = null;
  let liningBoundVert: Int32Array | null = null;
  let liningBoundVert3: Int32Array | null = null;
  let liningBoundWeight: Float64Array | null = null;
  let liningRhs0: Float64Array | null = null;
  let liningRhs1: Float64Array | null = null;
  let liningRhs2: Float64Array | null = null;
  if (liningField?.field !== undefined && liningField.field !== null) {
    const field: IHumanHarmonicField = liningField.field;
    const rowsList: number[] = [];
    const vertsList: number[] = [];
    const weightsList: number[] = [];
    field.boundary((i: number, v: number, weight: number): void => {
      rowsList.push(i);
      vertsList.push(v);
      weightsList.push(weight);
    });
    const edgeCount: number = rowsList.length;
    liningBoundRow = Int32Array.from(rowsList);
    liningBoundVert = Int32Array.from(vertsList);
    liningBoundVert3 = new Int32Array(edgeCount);
    for (let e: number = 0; e < edgeCount; ++e)
      liningBoundVert3[e] = 3 * liningBoundVert[e]!;
    liningBoundWeight = Float64Array.from(weightsList);
    liningRhs0 = new Float64Array(field.nodes.length);
    liningRhs1 = new Float64Array(field.nodes.length);
    liningRhs2 = new Float64Array(field.nodes.length);
  }

  /** Extend the skin motion with the fixed jaw or the jaw at this key. */
  function extendLining(posed?: Float64Array, harmonic: boolean = true): void {
    if (harmonic && liningField) {
      // Reconstruct the boundary displacement, including the rigid jaw.
      // The fixed head has no row in the compact channel vertex list.
      if (posed !== undefined) {
        for (let ci: number = 0; ci < creaseCount; ++ci) {
          const j: number = creaseV3[ci]!;
          const h: number = creaseH3[ci]!;
          soft[j] =
            posed[h]! + soft[h]! - positions[h]! + positions[j]! - posed[j]!;
          soft[j +
            1] =
            posed[h +
            1]! + soft[h +
            1]! - positions[h +
            1]! + positions[j +
            1]! - posed[j +
            1]!;
          soft[j +
            2] =
            posed[h +
            2]! + soft[h +
            2]! - positions[h +
            2]! + positions[j +
            2]! - posed[j +
            2]!;
        }
      } else {
        for (let ci: number = 0; ci < creaseCount; ++ci) {
          const j: number = creaseV3[ci]!;
          const h: number = creaseH3[ci]!;
          soft[j] = soft[h]!;
          soft[j + 1] = soft[h + 1]!;
          soft[j + 2] = soft[h + 2]!;
        }
      }
      if (liningField.field) {
        const bRow: Int32Array = liningBoundRow!;
        const bVert: Int32Array = liningBoundVert!;
        const bVert3: Int32Array = liningBoundVert3!;
        const bWeight: Float64Array = liningBoundWeight!;
        const sum0: Float64Array = liningRhs0!;
        const sum1: Float64Array = liningRhs1!;
        const sum2: Float64Array = liningRhs2!;
        const edgeCount: number = bRow.length;
        if (posed !== undefined) {
          for (let e: number = 0; e < edgeCount; ++e) {
            const row: number = bRow[e]!;
            const v: number = bVert[e]!;
            const j: number = bVert3[e]!;
            const w: number = bWeight[e]!;
            if (support[v]) {
              sum0[row] =
                sum0[row]! + w * (posed[j]! - positions[j]! +
                soft[j]!);
              sum1[row] =
                sum1[row]! + w * (posed[j +
                1]! - positions[j +
                1]! +
                soft[j +
                1]!);
              sum2[row] =
                sum2[row]! + w * (posed[j +
                2]! - positions[j +
                2]! +
                soft[j +
                2]!);
            } else {
              sum0[row] = sum0[row]! + w * soft[j]!;
              sum1[row] = sum1[row]! + w * soft[j + 1]!;
              sum2[row] = sum2[row]! + w * soft[j + 2]!;
            }
          }
        } else {
          for (let e: number = 0; e < edgeCount; ++e) {
            const row: number = bRow[e]!;
            const j: number = bVert3[e]!;
            const w: number = bWeight[e]!;
            sum0[row] = sum0[row]! + w * soft[j]!;
            sum1[row] = sum1[row]! + w * soft[j + 1]!;
            sum2[row] = sum2[row]! + w * soft[j + 2]!;
          }
        }
        const [v0, v1, v2]: [Float64Array, Float64Array, Float64Array] =
          liningField.field.solve3(sum0, sum1, sum2);
        const lVerts: readonly number[] | Int32Array = liningField.vertices;
        const lRows: readonly number[] | Int32Array = liningField.rows;
        if (posed !== undefined) {
          for (let i: number = 0; i < lVerts.length; ++i) {
            const j: number = 3 * lVerts[i]!;
            const rIdx: number = lRows[i]!;
            soft[j] = v0[rIdx]! + positions[j]! - posed[j]!;
            soft[j + 1] = v1[rIdx]! + positions[j + 1]! - posed[j + 1]!;
            soft[j + 2] = v2[rIdx]! + positions[j + 2]! - posed[j + 2]!;
          }
        } else {
          for (let i: number = 0; i < lVerts.length; ++i) {
            const j: number = 3 * lVerts[i]!;
            const rIdx: number = lRows[i]!;
            soft[j] = v0[rIdx]!;
            soft[j + 1] = v1[rIdx]!;
            soft[j + 2] = v2[rIdx]!;
          }
        }
        sum0.fill(0);
        sum1.fill(0);
        sum2.fill(0);
      }
      return;
    }
    if (!followers) return;
    for (let n: number = 0; n < followers.vertices.length; ++n) {
      const v: number = followers.vertices[n]!;
      for (
        let k: number = followers.starts[n]!;
        k < followers.starts[n +
        1]!;
        ++k
      ) {
        const leader: number = followers.leaders[k]!;
        const w: number = followers.weights[k]!;
        soft[3 * v] = soft[3 * v]! + w * soft[3 * leader]!;
        soft[3 * v + 1] = soft[3 * v + 1]! + w * soft[3 * leader + 1]!;
        soft[3 * v + 2] = soft[3 * v + 2]! + w * soft[3 * leader + 2]!;
      }
    }
  }

  const carriedByName: Map<string, IAutoMovieMeshMorphTarget> = new Map();
  for (const t of input.carried) carriedByName.set(t.name, t);
  const channels: readonly IHumanJawRig.IMotion[] =
    open === undefined || open === jaw.channels[0]
      ? jaw.channels
      : [
          open,
          ...jaw.channels.filter((c: IHumanJawRig.IMotion): boolean => c !== open),
        ];
  function articulate(channel: IHumanJawRig.IMotion): void {
    const turn: IHumanRigidMotion = about(channel.rotation, pivot);
    const placeTurn: IBlendTable = prepareBlend(
      turn,
      input.method,
      boundSlotCount,
    );
    const [x, y, z]: AutoMovieVector3Tuple = turn.translation;
    const [dx, dy, dz]: AutoMovieVector3Tuple = channel.residual;
    const sameTurnJaw: boolean = dx === 0 && dy === 0 && dz === 0;
    const placeJaw: IBlendTable =
      sameTurnJaw && bound === jawWeights
        ? placeTurn
        : prepareBlend(
            {
              rotation: channel.rotation,
              translation: [x + dx, y + dy, z + dz],
            },
            input.method,
            jawSlotCount,
          );
    const donor: IHumanRigidMotion | undefined = input.motions.get(
      channel.channel,
    );
    const placeDonor: IBlendTable | undefined =
      donor && prepareBlend(donor, input.method, jawSlotCount);
    const source: IAutoMovieMeshMorphTarget | undefined = carriedByName.get(
      channel.channel,
    );
    const speech: boolean = channel.channel.startsWith("viseme_");
    const active: boolean = channel === open || speech;
    if (active && paths === undefined)
      paths = mouth && lipContact && rimSides?.some((side: number): boolean => side !== 0)
        ? prepareHumanLipOpening(mouth, rimSides, lipContact, positions, lining, includeLip, pivot, lipSides)
        : null;
    const whole: boolean = active || coupled;
    const vertices: number[] = whole ? [...weighed] : weighed.slice(0, common);
    if (
      source !== undefined &&
      source.indices !== undefined &&
      source.indices !== null
    ) {
      const sIdx: readonly number[] | Uint32Array = source.indices;
      const sPos: readonly number[] | Float32Array = source.positions;
      for (let r: number = 0; r < sIdx.length; ++r) {
        const v: number = sIdx[r]!;
        const vOff: number = 3 * v;
        const rOff: number = 3 * r;
        carried[vOff] = sPos[rOff]!;
        carried[vOff + 1] = sPos[rOff + 1]!;
        carried[vOff + 2] = sPos[rOff + 2]!;
        if (support[v] === 0 || (!whole &&
          support[v] === oralOnly))
          vertices.push(v);
      }
    }

    const seal: ReturnType<typeof closeHumanBilabialRim> =
      channel.channel === "viseme_PP" && rimSides
        ? closeHumanBilabialRim(positions, rimSides, carried, support, vertices)
        : undefined;
    const lip: ReturnType<ReturnType<typeof prepareHumanLipOpening>> | undefined =
      active ? paths?.(channel, carried) : undefined;
    const compress: boolean = speech || coupled;
    if (compress) prepareWalls();
    const relief: ReturnType<typeof prepareHumanLipCompression> | undefined =
      compress ? compression : undefined;
    const rigid: IBlend["apply"] | undefined =
      (speech || channel !== open) && relief && clearance
        ? placeJaw.atWeight(1).apply
        : undefined;
    // Read the soft component on the skin. Reuse the consumed donor
    // buffer for the jaw's posed positions until the lining has followed.
    for (let k: number = 0; k < vertices.length; ++k) {
      const v: number = vertices[k]!;
      const vOff: number = 3 * v;
      const px: number = positions[vOff]!;
      const py: number = positions[vOff + 1]!;
      const pz: number = positions[vOff + 2]!;
      const jw: number = jawWeights[v]!;
      if (jw === 0) {
        mh[0] = px;
        mh[1] = py;
        mh[2] = pz;
        if (lining[v] !== 1) {
          soft[vOff] = carried[vOff]!;
          soft[vOff + 1] = carried[vOff + 1]!;
          soft[vOff + 2] = carried[vOff + 2]!;
          if (
            lip !== undefined ||
            (rigid !== undefined &&
            clearance !== undefined)
          ) {
            point[0] = px;
            point[1] = py;
            point[2] = pz;
            lip?.(v, point, mh, soft);
            if (rigid && clearance) clearance(v, point, mh, soft, rigid);
          }
        }
      } else {
        const jSlot: number = jawSlotOf[v]!;
        placeJaw.applySlot(jSlot, jw, px, py, pz, mh);
        if (lining[v] !== 1) {
          if (placeDonor !== undefined) {
            placeDonor.applySlot(jSlot, jw, px, py, pz, hm);
            soft[vOff] = carried[vOff]! - (hm[0]! - px);
            soft[vOff + 1] = carried[vOff + 1]! - (hm[1]! - py);
            soft[vOff + 2] = carried[vOff + 2]! - (hm[2]! - pz);
          } else {
            soft[vOff] = carried[vOff]!;
            soft[vOff + 1] = carried[vOff + 1]!;
            soft[vOff + 2] = carried[vOff + 2]!;
          }
          if (
            lip !== undefined ||
            (rigid !== undefined &&
            clearance !== undefined)
          ) {
            point[0] = px;
            point[1] = py;
            point[2] = pz;
            lip?.(v, point, mh, soft);
            // The free lining must inherit any change to its rim's motion.
            if (rigid && clearance) clearance(v, point, mh, soft, rigid);
          }
        }
      }
      carried[vOff] = mh[0]!;
      carried[vOff + 1] = mh[1]!;
      carried[vOff + 2] = mh[2]!;
    }
    extendLining(carried, coupled || lip !== undefined);

    // The oral field lives in posed space. Complete the displacement
    // before subtracting the joint or storing a sparse corrective.
    if (coupled) {
      for (let k: number = 0; k < vertices.length; ++k) {
        const v: number = vertices[k]!;
        const i: number = 3 * v;
        const px: number = carried[i]! + soft[i]!;
        const py: number = carried[i + 1]! + soft[i + 1]!;
        const pz: number = carried[i + 2]! + soft[i + 2]!;
        soft[i] = px + (relief?.(v, px, py, pz) ?? 0) - positions[i]!;
        soft[i + 1] = py - positions[i + 1]!;
        soft[i + 2] = pz - positions[i + 2]!;
      }
      if (channel === open)
        transfer = prepareHumanOralTransfer({
          positions, indices: input.indices!, mouth: mouth!, lining, attached: wall(),
          pivot, jawWeights, opening: soft,
        });
      if (transfer) {
        if (channel === open) {
          if (redistributeJaw) {
            bound = jawWeights.slice();
            transfer.bind((v: number, share: number): void => {
              bound[v] = redistributeJaw(v, share);
            });
            const rebuilt: { slotOf: Int32Array; count: number } =
              buildWeightSlots(bound);
            boundSlotOf = rebuilt.slotOf;
            boundSlotCount = rebuilt.count;
          }
          // The opening determines the common support. A stationary head
          // vertex may acquire jaw weight even if no donor listed it.
          const extra: Set<number> = new Set(vertices.slice(weighed.length));
          for (const v of transfer.vertices) {
            if (support[v]) continue;
            include(v);
            if (extra.has(v)) continue;
            vertices.push(v);
            const vOff: number = 3 * v;
            carried[vOff] = positions[vOff]!;
            carried[vOff + 1] = positions[vOff + 1]!;
            carried[vOff + 2] = positions[vOff + 2]!;
          }
        }
        if (onSubStage !== undefined) ++oralTransferApplies;
        transfer.apply(soft, placeTurn.atWeight(1).apply);
        seal?.(soft);
      }
    }
    // If `jawOpen` rebuilt `bound` via `redistributeJaw`, bind a fresh turn
    // slot table aligned to `boundSlotOf` so slots match `bound[v]`.
    const turnBound: IBlendTable =
      bound !== jawWeights && channel === open
        ? prepareBlend(turn, input.method, boundSlotCount)
        : placeTurn;
    const base: ArrayLike<number> = coupled ? positions : carried;
    let movedCount: number = 0;
    const sameRest: boolean = rest === positions;
    const keepRimBase: boolean =
      !sameRest && seal !== undefined && rimSides !== undefined;
    for (let k: number = 0; k < vertices.length; ++k) {
      const v: number = vertices[k]!;
      const vOff: number = 3 * v;
      const w: number = bound[v]!;
      let jx: number;
      let jy: number;
      let jz: number;
      if (w === 0) {
        let tx: number = base[vOff]! + soft[vOff]!;
        const ty: number = base[vOff + 1]! + soft[vOff + 1]!;
        const tz: number = base[vOff + 2]! + soft[vOff + 2]!;
        if (!coupled && relief !== undefined) tx = tx + relief(v, tx, ty, tz);
        jx = tx - rest[vOff]!;
        jy = ty - rest[vOff + 1]!;
        jz = tz - rest[vOff + 2]!;
      } else {
        const bSlot: number = boundSlotOf[v]!;
        if (sameRest && sameTurnJaw && w === jawWeights[v]) {
          joint[0] = carried[vOff]!;
          joint[1] = carried[vOff + 1]!;
          joint[2] = carried[vOff + 2]!;
        } else {
          turnBound.applySlot(
            bSlot,
            w,
            rest[vOff]!,
            rest[vOff + 1]!,
            rest[vOff + 2]!,
            joint,
          );
        }
        let tx: number = base[vOff]! + soft[vOff]!;
        const ty: number = base[vOff + 1]! + soft[vOff + 1]!;
        const tz: number = base[vOff + 2]! + soft[vOff + 2]!;
        if (!coupled && relief !== undefined) tx = tx + relief(v, tx, ty, tz);
        turnBound.solveSlot(
          bSlot,
          w,
          tx - joint[0]!,
          ty - joint[1]!,
          tz - joint[2]!,
          joint,
        );
        jx = joint[0]!;
        jy = joint[1]!;
        jz = joint[2]!;
      }
      if (jx === 0 && jy === 0 && jz === 0) continue;
      const magnitude: number = Math.hypot(jx, jy, jz);
      const keepRim: boolean = keepRimBase && rimSides![v] !== 0;
      if (keepRim ? magnitude === 0 : magnitude <= SIGNIFICANT_SHIFT) continue;
      shift[vOff] = jx;
      shift[vOff + 1] = jy;
      shift[vOff + 2] = jz;
      movedBuf[movedCount++] = v;
    }
    for (let k: number = 0; k < vertices.length; ++k) {
      const vOff: number = 3 * vertices[k]!;
      carried[vOff] = 0;
      carried[vOff + 1] = 0;
      carried[vOff + 2] = 0;
      soft[vOff] = 0;
      soft[vOff + 1] = 0;
      soft[vOff + 2] = 0;
    }
    // The driver's two or three control points lie on the same line. It
    // holds the endpoint outputs outside the interval.
    const weight: number = opening === undefined || open === undefined
      ? 0
      : Math.max(0, Math.min(channel.flexion, Math.max(open.flexion, jaw.flexionLimit))) /
        open.flexion;
    if (movedCount === 0 && weight === 0) return;
    // The buffer serves the next channel too, so the target keeps a list of its own.
    const moved: number[] = Array.from(movedBuf.subarray(0, movedCount).sort());
    // The target's surface is the posed one, and its normals turn back by the
    // skinning's inverse (`prepareHumanSkinTargetShape`).
    if (onSubStage !== undefined) ++shapeCalls;
    const stored: IHumanJawTargetShape = input.shape(shift, moved, {
      at: (v: number, out: number[]): void => {
        const vOff: number = 3 * v;
        const w: number = bound[v]!;
        const rx: number = rest[vOff]! + shift[vOff]!;
        const ry: number = rest[vOff + 1]! + shift[vOff + 1]!;
        const rz: number = rest[vOff + 2]! + shift[vOff + 2]!;
        if (w === 0) {
          out[0] = rx;
          out[1] = ry;
          out[2] = rz;
          return;
        }
        turnBound.applySlot(boundSlotOf[v]!, w, rx, ry, rz, out);
      },
      back: (v: number, normal: readonly number[], out: number[]): void => {
        const w: number = bound[v]!;
        if (w === 0) {
          out[0] = normal[0]!;
          out[1] = normal[1]!;
          out[2] = normal[2]!;
          return;
        }
        turnBound.solveSlot(
          boundSlotOf[v]!,
          w,
          normal[0]!,
          normal[1]!,
          normal[2]!,
          out,
        );
      },
    });
    for (let k: number = 0; k < movedCount; ++k) {
      const vOff: number = 3 * moved[k]!;
      shift[vOff] = 0;
      shift[vOff + 1] = 0;
      shift[vOff + 2] = 0;
    }
    if (channel.channel !== "jawOpen") {
      const residual: IHumanJawTargetShape = weight === 0
        ? stored
        : subtractHumanJawCorrective(stored, opening!, weight);
      targets.push({ name: channel.channel, ...residual });
      return;
    }
    opening = stored;
    const full: number = open!.flexion;
    targets.push({
      name: "jaw_open_corrective",
      ...stored,
      driver: {
        factors: [
          {
            type: "joint",
            bone: "jaw",
            axis: "flexion",
            curve: {
              points:
                jaw.flexionLimit > full
                  ? [
                      { source: 0, output: 0 },
                      { source: full, output: 1 },
                      { source: jaw.flexionLimit, output: jaw.flexionLimit / full },
                    ]
                  : [
                      { source: 0, output: 0 },
                      { source: full, output: 1 },
                    ],
            },
          },
        ],
      },
    });
  }
  // The opening channel establishes jaw weights for every remaining target.
  for (const channel of channels) articulate(channel);
  if (onSubStage !== undefined) {
    onSubStage({
      stage: "faceUnits",
      subStage: "jawArticulation",
      milliseconds: performance.now() - tArticulation,
      counts: {
        articulationChannels: channels.length,
        articulationTargets: targets.length,
        oralTransferApplies,
        harmonicSolves: (harmonicProfile?.solves ?? 0) - artBaseSolves,
        harmonicCgIterations: (harmonicProfile?.iterations ?? 0) - artBaseIters,
        shapeCalls,
      },
    });
  }
  return { face: prepareDirectFace(transfer), articulation: targets };

  function prepareDirectFace(
    oral: IHumanOralTransfer | null,
  ): IAutoMovieMeshMorphTarget[] {
    const tDirect: number = track ? performance.now() : 0;
    const directBaseSolves: number = harmonicProfile?.solves ?? 0;
    const directBaseIters: number = harmonicProfile?.iterations ?? 0;
    let directOralTransferApplies: number = 0;
    let directShapeCalls: number = 0;
    // Direct facial channels have no jaw turn. Use the same wall and
    // displacement field, computing the normal fan only on the final shape.
    const face: IAutoMovieMeshMorphTarget[] = [];
    if (oral && input.face?.length) {
      for (const v of weighed) support[v] = 0;
      for (const v of oral.vertices) support[v] = 1;
    }
    for (const source of input.face ?? []) {
      // The HM08 carrier always returns a sparse list.
      const indices: readonly number[] | Uint32Array = source.indices!;
      const sPos: readonly number[] | Float32Array = source.positions;
      let field: IHumanOralTransfer | null = null;
      if (oral !== null) {
        for (let row: number = 0; row < indices.length; ++row) {
          const v: number = indices[row]!;
          if (support[v] === 1 && lining[v] === 0) {
            const rOff: number = 3 * row;
            if (
              sPos[rOff] !== 0 ||
              sPos[rOff +
              1] !== 0 ||
              sPos[rOff +
              2] !== 0
            ) {
              field = oral;
              break;
            }
          }
        }
      }
      if (!field && source.normals !== null) {
        face.push(source);
        continue;
      }
      const vertices: number[] = field ? [...field.vertices] : [];
      if (field) prepareWalls();
      for (let row: number = 0; row < indices.length; ++row) {
        const v: number = indices[row]!;
        if (field && lining[v]) continue;
        const i: number = 3 * v;
        const rOff: number = 3 * row;
        soft[i] = sPos[rOff]!;
        soft[i + 1] = sPos[rOff + 1]!;
        soft[i + 2] = sPos[rOff + 2]!;
        if (!field || !support[v]) vertices.push(v);
        else if (clearance) {
          read(positions, v, point);
          clearance(v, point, point, soft);
        }
      }
      if (field) {
        extendLining();
        const fVerts: readonly number[] = field.vertices;
        for (let k: number = 0; k < fVerts.length; ++k) {
          const v: number = fVerts[k]!;
          const i: number = 3 * v;
          const sx: number = soft[i]!;
          const sy: number = soft[i + 1]!;
          const sz: number = soft[i + 2]!;
          if (sx === 0 && sy === 0 && sz === 0) continue;
          soft[i] =
            sx +
            compression!(
              v,
              positions[i]! + sx,
              positions[i + 1]! + sy,
              positions[i + 2]! + sz,
            );
        }
        if (track) ++directOralTransferApplies;
        field.apply(soft);
      }
      let moved: number[];
      if (field) {
        moved = [];
        for (let k: number = 0; k < vertices.length; ++k) {
          const v: number = vertices[k]!;
          const i: number = 3 * v;
          if (
            Math.hypot(soft[i]!, soft[i + 1]!, soft[i + 2]!) >=
            SIGNIFICANT_SHIFT
          )
            moved.push(v);
        }
      } else {
        moved = vertices;
      }
      if (track) ++directShapeCalls;
      face.push({ name: source.name, ...input.shape(soft, moved) });
      for (let k: number = 0; k < vertices.length; ++k) {
        const vOff: number = 3 * vertices[k]!;
        soft[vOff] = 0;
        soft[vOff + 1] = 0;
        soft[vOff + 2] = 0;
      }
    }
    if (onSubStage !== undefined) {
      onSubStage({
        stage: "faceUnits",
        subStage: "jawDirectFace",
        milliseconds: performance.now() - tDirect,
        counts: {
          directFaceChannels: input.face?.length ?? 0,
          directFaceTargets: face.length,
          oralTransferApplies: directOralTransferApplies,
          harmonicSolves: (harmonicProfile?.solves ?? 0) - directBaseSolves,
          harmonicCgIterations:
            (harmonicProfile?.iterations ?? 0) - directBaseIters,
          shapeCalls: directShapeCalls,
        },
      });
    }
    return face;
  }
}
