import type { IPlaybackJointManifold } from "./IPlaybackJointManifold";
import type { IPlaybackJointSpec } from "./IPlaybackJointSpec";
import type { ISkeletonTrackPlayback } from "./ISkeletonTrackPlayback";
import { preparePlaybackPlants } from "./preparePlaybackPlants";
import { resolvePlaybackJointManifold } from "./resolvePlaybackJointManifold";

/** Sentinel value in flat `Float64Array` buffers selecting world-arc SLERP fallback. */
const FALLBACK_SENTINEL: number = Infinity;

/**
 * Prepare a zero-allocation flat-buffer skeleton playback evaluator over packed
 * world bone keyframes.
 *
 * Recovers parent-local offsets in parent-first topological order. Unconstrained
 * joints follow world arcs except where a nearly fixed link inherits a constrained
 * ancestor?s motion. Such links interpolate their measured local arcs. Constrained 0/1/2-DOF
 * joints whose stored endpoints lie on their locked-axis manifold interpolate
 * directly on that manifold in parent space, preventing off-manifold SLERP drift
 * and Euler gimbal amplification near 90° without masking genuine source
 * locked-axis excursions.
 */
export function prepareSkeletonTrackPlayback(
  specs: readonly IPlaybackJointSpec[],
  values: ArrayLike<number>,
  width: number,
  first: number,
  count: number,
  entrySize: number,
  positionScale: number,
  manifoldTolerance: number = DEFAULT_MANIFOLD_TOLERANCE,
  clock?: { fps: number; frames: number; duration?: number },
): ISkeletonTrackPlayback {
  const size: number = specs.length;
  const state: Uint8Array = new Uint8Array(size); // 0 = unvisited, 1 = active, 2 = done
  const sorted: IBoundJoint[] = [];
  let constrainedCount: number = 0;

  function visit(index: number): void {
    if (state[index] === 2) return;
    if (state[index] === 1)
      throw new Error(`Cyclic bone hierarchy at joint ${index}`);
    state[index] = 1;
    const spec: IPlaybackJointSpec = specs[index]!;
    const parent: number = spec.parent >= 0 && spec.parent < size
      ? spec.parent
      : -1;
    if (parent >= 0) visit(parent);
    const manifold: IPlaybackJointManifold | null =
      parent >= 0
        ? resolvePlaybackJointManifold(
            spec.axes,
            spec.constraint,
            spec.restRotation,
            spec.reflected,
          )
        : null;
    sorted.push({
      index,
      parent,
      manifold,
      slot: manifold !== null ? constrainedCount++ : -1,
    });
    state[index] = 2;
  }
  for (let i: number = 0; i < size; ++i) visit(i);
  const plants = clock && count > 1 && specs.some((spec) => spec.plants?.length)
    ? preparePlaybackPlants(
        specs,
        sorted,
        values,
        width,
        first,
        count,
        entrySize,
        positionScale,
        clock,
      )
    : undefined;

  // Per joint per frame: [dx, dy, dz, qx, qy, qz, qw, outgoingHalfAngle].
  const stride: number = size * 8;
  const keys: Float64Array = new Float64Array(count * stride);
  // Per constrained joint per frame: [phi, tau, dPhi, dTau]. `dPhi` is `FALLBACK_SENTINEL` when fallback applies.
  const hingeStride: number = constrainedCount * 4;
  const hinges: Float64Array | undefined =
    constrainedCount > 0 ? new Float64Array(count * hingeStride) : undefined;
  // Only descendants of manifold joints can inherit a non-world arc.
  // Store their local quaternion and signed outgoing half-angle. `FALLBACK_SENTINEL`
  // selects the original world arc for a moving joint.
  const localSlot = new Int32Array(size).fill(-1);
  let localCount = 0;
  for (const { index, parent, manifold } of sorted) {
    if (manifold !== null) localSlot[index] = -2;
    else if (parent >= 0 && localSlot[parent] !== -1)
      localSlot[index] = localCount++;
  }
  const localStride = localCount * 5;
  const locals = new Float64Array(count * localStride);
  const tempPos: Float64Array = new Float64Array(3);

  for (let f: number = 0; f < count; ++f) {
    const base: number = (first + f) * width;
    const frameKeyBase: number = f * stride;
    const frameHingeBase: number = f * hingeStride;
    for (let s: number = 0; s < size; ++s) {
      const { index, parent, manifold, slot } = sorted[s]!;
      const stored: number = base + index * entrySize;
      const key: number = frameKeyBase + index * 8;
      let qx: number = values[stored + 3]!;
      let qy: number = values[stored + 4]!;
      let qz: number = values[stored + 5]!;
      let qw: number = values[stored + 6]!;
      const qLen: number = Math.hypot(qx, qy, qz, qw) || 1;
      qx /= qLen;
      qy /= qLen;
      qz /= qLen;
      qw /= qLen;
      // Canonicalize exact half turns with the first nonzero component
      // (SciPy e29dcb65 _quat_canonical_single).
      if ((qw || qx || qy || qz) < 0) {
        qx = -qx;
        qy = -qy;
        qz = -qz;
        qw = -qw;
      }

      let px: number = values[stored]!;
      let py: number = values[stored + 1]!;
      let pz: number = values[stored + 2]!;
      let invPx: number = 0, invPy: number = 0, invPz: number = 0, invPw: number = 1;
      if (parent >= 0) {
        const pStored: number = base + parent * entrySize;
        const pKey: number = frameKeyBase + parent * 8;
        invPx = -keys[pKey + 3]!;
        invPy = -keys[pKey + 4]!;
        invPz = -keys[pKey + 5]!;
        invPw = keys[pKey + 6]!;
        rotateVectorInto(
          invPx,
          invPy,
          invPz,
          invPw,
          px - values[pStored]!,
          py - values[pStored + 1]!,
          pz - values[pStored + 2]!,
          tempPos,
          0,
        );
        px = tempPos[0]!;
        py = tempPos[1]!;
        pz = tempPos[2]!;
      }
      keys[key] = px / positionScale;
      keys[key + 1] = py / positionScale;
      keys[key + 2] = pz / positionScale;
      keys[key + 3] = qx;
      keys[key + 4] = qy;
      keys[key + 5] = qz;
      keys[key + 6] = qw;

      if (f > 0) {
        const prev: number = key - stride;
        const dot: number =
          keys[prev + 3]! * qx + keys[prev + 4]! * qy +
          keys[prev + 5]! * qz + keys[prev + 6]! * qw;
        const angle: number = Math.acos(Math.min(1, Math.abs(dot)));
        keys[prev + 7] = dot < 0 ? -angle : angle;
      }

      if (manifold !== null && hinges !== undefined) {
        const h: number = frameHingeBase + slot * 4;
        // Parent-local quaternion: q_local = Q_parent^-1 * Q_child.
        let lx: number = invPw * qx + invPx * qw + invPy * qz - invPz * qy;
        let ly: number = invPw * qy - invPx * qz + invPy * qw + invPz * qx;
        let lz: number = invPw * qz + invPx * qy - invPy * qx + invPz * qw;
        let lw: number = invPw * qw - invPx * qx - invPy * qy - invPz * qz;
        if (manifold.undoRest !== undefined) {
          const ux: number = manifold.undoRest.x;
          const uy: number = manifold.undoRest.y;
          const uz: number = manifold.undoRest.z;
          const uw: number = manifold.undoRest.w;
          const rx: number = uw * lx + ux * lw + uy * lz - uz * ly;
          const ry: number = uw * ly - ux * lz + uy * lw + uz * lx;
          const rz: number = uw * lz + ux * ly - uy * lx + uz * lw;
          const rw: number = uw * lw - ux * lx - uy * ly - uz * lz;
          lx = rx;
          ly = ry;
          lz = rz;
          lw = rw;
        }
        // Project onto right-handed orthonormal basis (u, v, w = u × v).
        const a: number = lx * manifold.ux +
          ly * manifold.uy +
          lz * manifold.uz;
        const b: number = lx * manifold.vx +
          ly * manifold.vy +
          lz * manifold.vz;
        const c: number = lx * manifold.wx +
          ly * manifold.wy +
          lz * manifold.wz;
        const d: number = lw;
        const offManifold: number =
          manifold.dof === 2
            ? Math.abs(2 * (c * d - a * b))
            : manifold.dof === 1
              ? 2 * Math.hypot(b, c)
              : 2 * Math.hypot(a, b, c);
        if (offManifold <= manifoldTolerance) {
          if (manifold.dof === 2) {
            hinges[h] =
              Math.atan2(2 * (a * d + b * c), d * d + b * b - a * a - c * c);
            hinges[h +
              1] =
              Math.atan2(2 * (b * d + a * c), d * d + a * a - b * b - c * c);
          } else if (manifold.dof === 1) {
            hinges[h] = Math.atan2(2 * a * d, d * d - a * a);
            hinges[h + 1] = 0;
          } else {
            hinges[h] = 0;
            hinges[h + 1] = 0;
          }
        } else {
          hinges[h] = FALLBACK_SENTINEL;
          hinges[h + 1] = FALLBACK_SENTINEL;
        }
        hinges[h + 2] = FALLBACK_SENTINEL;
        hinges[h + 3] = 0;
        if (f > 0) {
          const prevH: number = h - hingeStride;
          const prevPhi: number = hinges[prevH]!;
          const curPhi: number = hinges[h]!;
          if (prevPhi !== FALLBACK_SENTINEL && curPhi !== FALLBACK_SENTINEL) {
            hinges[prevH + 2] = wrapRadians(curPhi - prevPhi);
            hinges[prevH +
              3] =
              manifold.dof === 2 ? wrapRadians(hinges[h + 1]! - hinges[prevH + 1]!) : 0;
          }
        }
      } else if (localSlot[index]! >= 0) {
        const at = f * localStride + localSlot[index]! * 5;
        multiplyQuatInto(
          invPx,
          invPy,
          invPz,
          invPw,
          qx,
          qy,
          qz,
          qw,
          locals,
          at,
        );
        locals[at + 4] = FALLBACK_SENTINEL;
        if (f === 0) continue;
        const prev = at - localStride;
        const dot = locals[prev]! * locals[at]! + locals[prev +
          1]! * locals[at +
          1]! +
          locals[prev +
            2]! * locals[at +
            2]! + locals[prev +
            3]! * locals[at +
            3]!;
        const sign = dot < 0 ? -1 : 1;
        // The quaternion chord is 2 sin(angle / 4). Unlike acos(dot)
        // this retains the small measured turn even near identity.
        const chord = Math.hypot(
          locals[prev]! - sign * locals[at]!,
          locals[prev + 1]! - sign * locals[at + 1]!,
          locals[prev + 2]! - sign * locals[at + 2]!,
          locals[prev + 3]! - sign * locals[at + 3]!,
        );
        const half = 2 * Math.asin(chord / 2);
        if (2 * half <= manifoldTolerance) locals[prev + 4] = sign * half;
      }
    }
  }

  const positions: Float64Array = new Float64Array(size * 3);
  const rotations: Float64Array = new Float64Array(size * 4);
  const snapped: Uint8Array = new Uint8Array(size);

  function evaluate(
    frame: number,
    t: number,
    outPos: Float64Array,
    outRot: Float64Array,
  ): void {
    const f: number = frame - first;
    const base: number = f * stride;
    const hingeBase: number = f * hingeStride;
    for (let s: number = 0; s < size; ++s) {
      const { index, parent, manifold, slot } = sorted[s]!;
      const a: number = base + index * 8;
      const b: number = a + stride;
      const pAt: number = index * 3;
      const rAt: number = index * 4;
      const dx: number = keys[a]! + (keys[b]! - keys[a]!) * t;
      const dy: number = keys[a + 1]! + (keys[b + 1]! - keys[a + 1]!) * t;
      const dz: number = keys[a + 2]! + (keys[b + 2]! - keys[a + 2]!) * t;
      if (parent >= 0) {
        const pr: number = parent * 4;
        const pp: number = parent * 3;
        rotateVectorInto(
          outRot[pr]!,
          outRot[pr + 1]!,
          outRot[pr + 2]!,
          outRot[pr + 3]!,
          dx,
          dy,
          dz,
          outPos,
          pAt,
        );
        outPos[pAt] = outPos[pAt]! + outPos[pp]!;
        outPos[pAt + 1] = outPos[pAt + 1]! + outPos[pp + 1]!;
        outPos[pAt + 2] = outPos[pAt + 2]! + outPos[pp + 2]!;
      } else {
        outPos[pAt] = dx;
        outPos[pAt + 1] = dy;
        outPos[pAt + 2] = dz;
      }

      if (manifold !== null && hinges !== undefined && parent >= 0) {
        const h: number = hingeBase + slot * 4;
        const dPhi: number = hinges[h + 2]!;
        if (dPhi !== FALLBACK_SENTINEL) {
          const pr: number = parent * 4;
          composeManifoldWorld(
            outRot[pr]!,
            outRot[pr + 1]!,
            outRot[pr + 2]!,
            outRot[pr + 3]!,
            manifold,
            hinges[h]! + t * dPhi,
            hinges[h + 1]! + t * hinges[h + 3]!,
            outRot,
            rAt,
          );
          continue;
        }
      }

      const loc = f * localStride + localSlot[index]! * 5;
      const local = localSlot[index]! >= 0 &&
        locals[loc +
        4] !== FALLBACK_SENTINEL;
      const source = local ? locals : keys;
      const start = local ? loc : a + 3;
      const end = local ? loc + localStride : b + 3;
      const turn = source[start + 4]!;
      const angle: number = Math.abs(turn);
      if (angle === 0) {
        outRot[rAt] = source[start]!;
        outRot[rAt + 1] = source[start + 1]!;
        outRot[rAt + 2] = source[start + 2]!;
        outRot[rAt + 3] = source[start + 3]!;
      } else {
        const sine: number = Math.sin(angle);
        const p: number = Math.sin((1 - t) * angle) / sine;
        const q: number = Math.sin(t * turn) / sine;
        const rx: number = source[start]! * p + source[end]! * q;
        const ry: number = source[start + 1]! * p + source[end + 1]! * q;
        const rz: number = source[start + 2]! * p + source[end + 2]! * q;
        const rw: number = source[start + 3]! * p + source[end + 3]! * q;
        const len: number = Math.hypot(rx, ry, rz, rw) || 1;
        outRot[rAt] = rx / len;
        outRot[rAt + 1] = ry / len;
        outRot[rAt + 2] = rz / len;
        outRot[rAt + 3] = rw / len;
      }
      if (local) {
        const pr = parent * 4;
        multiplyQuatInto(
          outRot[pr]!,
          outRot[pr + 1]!,
          outRot[pr + 2]!,
          outRot[pr + 3]!,
          outRot[rAt]!,
          outRot[rAt + 1]!,
          outRot[rAt + 2]!,
          outRot[rAt + 3]!,
          outRot,
          rAt,
        );
      }
    }
    plants?.place(frame, t, outPos, outRot);
  }

  function pose(frame: number, t: number): void {
    evaluate(frame, t, positions, rotations);
  }

  function snap(frame: number): void {
    if (hinges === undefined) return;
    const f: number = frame - first;
    const base: number = f * stride;
    const hingeBase: number = f * hingeStride;
    for (let s: number = 0; s < size; ++s) {
      const { index, parent, manifold, slot } = sorted[s]!;
      if (manifold !== null && slot >= 0) {
        const h: number = hingeBase + slot * 4;
        const phi: number = hinges[h]!;
        if (phi === FALLBACK_SENTINEL) {
          snapped[index] = 0;
          continue;
        }
        let px: number, py: number, pz: number, pw: number;
        if (snapped[parent] === 1) {
          const pr: number = parent * 4;
          px =
            rotations[pr]!;
          py =
            rotations[pr +
            1]!;
          pz =
            rotations[pr +
            2]!;
          pw =
            rotations[pr +
            3]!;
        } else {
          const pKey: number = base + parent * 8 + 3;
          px =
            keys[pKey]!;
          py =
            keys[pKey +
            1]!;
          pz =
            keys[pKey +
            2]!;
          pw =
            keys[pKey +
            3]!;
        }
        composeManifoldWorld(
          px,
          py,
          pz,
          pw,
          manifold,
          phi,
          hinges[h + 1]!,
          rotations,
          index * 4,
        );
        snapped[index] = 1;
      } else if (localSlot[index]! >= 0 && snapped[parent] === 1) {
        const loc = f * localStride + localSlot[index]! * 5;
        if (
          locals[loc +
          4] !== FALLBACK_SENTINEL ||
          (f > 0 &&
          locals[loc - localStride +
          4] !== FALLBACK_SENTINEL)
        ) {
          const pr = parent * 4;
          multiplyQuatInto(
            rotations[pr]!,
            rotations[pr + 1]!,
            rotations[pr + 2]!,
            rotations[pr + 3]!,
            locals[loc]!,
            locals[loc + 1]!,
            locals[loc + 2]!,
            locals[loc + 3]!,
            rotations,
            index * 4,
          );
          snapped[index] = 1;
        } else {
          snapped[index] = 0;
        }
      } else {
        snapped[index] = 0;
      }
    }
  }

  function intervalBounds(
    frame: number,
    padding: Float64Array,
    turns: Float64Array,
  ): number {
    const f: number = frame - first;
    let maximum: number = 0;
    const hingeBase: number = f * hingeStride;
    for (let s: number = 0; s < size; ++s) {
      const { index, parent, manifold, slot } = sorted[s]!;
      if (manifold !== null && hinges !== undefined && parent >= 0) {
        const h: number = hingeBase + slot * 4;
        const dPhi: number = hinges[h + 2]!;
        if (dPhi !== FALLBACK_SENTINEL) {
          const parentTurn: number = turns[parent]!;
          const absPhi: number = Math.abs(dPhi);
          const absTau: number = Math.abs(hinges[h + 3]!);
          const omega: number = parentTurn + absPhi + absTau;
          const alpha: number = parentTurn * (absPhi +
            absTau) +
            absPhi * absTau;
          turns[index] = Math.sqrt(omega * omega + alpha);
        } else turns[index] = 2 * Math.abs(keys[f * stride + index * 8 + 7]!);
      } else if (localSlot[index]! >= 0 &&
          locals[f * localStride +
            localSlot[index]! * 5 +
            4] !== FALLBACK_SENTINEL) {
        const relative = 2 *
          Math.abs(locals[f * localStride + localSlot[index]! * 5 + 4]!);
        const inherited = turns[parent]!;
        turns[index] =
          Math.sqrt((inherited + relative) ** 2 + inherited * relative);
      } else turns[index] = 2 * Math.abs(keys[f * stride + index * 8 + 7]!);
      if (parent < 0) {
        padding[index] = 0;
        continue;
      }
      const key: number = f * stride + index * 8;
      const angle: number = turns[parent]!;
      let error: number = padding[parent]!;
      if (angle > 0) {
        const ax: number = keys[key]!;
        const ay: number = keys[key + 1]!;
        const az: number = keys[key + 2]!;
        const bx: number = keys[key + stride]!;
        const by: number = keys[key + stride + 1]!;
        const bz: number = keys[key + stride + 2]!;
        const radius: number = Math.max(
          Math.hypot(ax, ay, az),
          Math.hypot(bx, by, bz),
        );
        const delta: number = Math.hypot(bx - ax, by - ay, bz - az);
        error += angle * (angle * radius + 2 * delta) / 8;
      }
      padding[index] = error;
      maximum = Math.max(maximum, error);
    }
    return plants?.bound(frame, padding, turns, maximum) ?? maximum;
  }

  function sweep(
    visitPoint: Parameters<ISkeletonTrackPlayback["sweep"]>[0],
    attachments?: Parameters<ISkeletonTrackPlayback["sweep"]>[1],
  ): void {
    let samplePos: Float64Array | undefined;
    let sampleRot: Float64Array | undefined;
    const padding: Float64Array = new Float64Array(size);
    const turns: Float64Array = new Float64Array(size);
    const point = { x: 0, y: 0, z: 0 };
    const sampleOut = {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    function sample(frame: number, index: number, t: number) {
      if (samplePos === undefined || sampleRot === undefined) {
        samplePos = new Float64Array(size * 3);
        sampleRot = new Float64Array(size * 4);
      }
      evaluate(frame, t, samplePos, sampleRot);
      const pAt: number = index * 3;
      const rAt: number = index * 4;
      sampleOut.position.x = samplePos[pAt]!;
      sampleOut.position.y = samplePos[pAt + 1]!;
      sampleOut.position.z = samplePos[pAt + 2]!;
      sampleOut.rotation.x = sampleRot[rAt]!;
      sampleOut.rotation.y = sampleRot[rAt + 1]!;
      sampleOut.rotation.z = sampleRot[rAt + 2]!;
      sampleOut.rotation.w = sampleRot[rAt + 3]!;
      return sampleOut;
    }
    for (let f: number = 0; f + 1 < count; ++f) {
      const maximum: number = intervalBounds(first + f, padding, turns);
      attachments?.(
        first + f,
        visitPoint,
        padding,
        (index: number) => turns[index]!,
        sample,
      );
      if (maximum === 0) continue;
      const pieces: number = Math.ceil(Math.sqrt(2 * positionScale * maximum));
      const divisor: number = pieces * pieces;
      for (let i: number = 0; i <= pieces; ++i) {
        const endpoint: boolean = i === 0 || i === pieces;
        if (!endpoint) sample(first + f, 0, i / pieces);
        const base: number = (first + f + (i === pieces ? 1 : 0)) * width;
        for (let s: number = 0; s < size; ++s) {
          const { index } = sorted[s]!;
          const error: number = padding[index]!;
          if (error === 0) continue;
          if (endpoint) {
            const at: number = base + index * entrySize;
            point.x = values[at]! / positionScale;
            point.y = values[at + 1]! / positionScale;
            point.z = values[at + 2]! / positionScale;
          } else {
            const pAt: number = index * 3;
            point.x = samplePos![pAt]!;
            point.y = samplePos![pAt + 1]!;
            point.z = samplePos![pAt + 2]!;
          }
          visitPoint(point, error / divisor);
        }
      }
    }
  }

  return {
    size,
    hasConstrained: constrainedCount > 0,
    positions,
    rotations,
    snapped,
    pose,
    snap,
    intervalBounds,
    sweep,
  };
}

/**
 * Default off-manifold tolerance (`|2(cd - ab)|` for 2-DOF, `2*hypot(b, c)`
 * for 1-DOF, `2*hypot(a, b, c)` for 0-DOF) accepted as quantized zero
 * locked-axis rotation (`Int16` worst-case component roundoff yields `~2.5e-4`;
 * a genuine 1° excursion away from gimbal exceeds `3e-3`). Intervals exceeding
 * this band fall back to world-arc SLERP so real source excursions stay intact.
 */
const DEFAULT_MANIFOLD_TOLERANCE: number = 5e-4;

interface IBoundJoint {
  readonly index: number;
  readonly parent: number;
  readonly manifold: IPlaybackJointManifold | null;
  readonly slot: number;
}

function wrapRadians(delta: number): number {
  let wrapped: number = delta;
  while (wrapped > Math.PI) wrapped -= 2 * Math.PI;
  while (wrapped <= -Math.PI) wrapped += 2 * Math.PI;
  return wrapped;
}

/** Rotate vector `(vx, vy, vz)` by unit quaternion `(qx, qy, qz, qw)` into `out[at..at+2]`. */
function rotateVectorInto(
  qx: number, qy: number, qz: number, qw: number,
  vx: number, vy: number, vz: number,
  out: Float64Array, at: number,
): void {
  const tx: number = 2 * (qy * vz - qz * vy);
  const ty: number = 2 * (qz * vx - qx * vz);
  const tz: number = 2 * (qx * vy - qy * vx);
  out[at] = vx + qw * tx + (qy * tz - qz * ty);
  out[at + 1] = vy + qw * ty + (qz * tx - qx * tz);
  out[at + 2] = vz + qw * tz + (qx * ty - qy * tx);
}

/** Compose `parent * local` into `out[at..at+3]`. */
function multiplyQuatInto(
  ax: number, ay: number, az: number, aw: number,
  bx: number, by: number, bz: number, bw: number,
  out: Float64Array, at: number,
): void {
  out[at] = aw * bx + ax * bw + ay * bz - az * by;
  out[at + 1] = aw * by - ax * bz + ay * bw + az * bx;
  out[at + 2] = aw * bz + ax * by - ay * bx + az * bw;
  out[at + 3] = aw * bw - ax * bx - ay * by - az * bz;
}

/**
 * Evaluate a 0-, 1-, or 2-DOF constrained local rotation `rest * R_u(phi) * R_v(tau)`
 * and compose it with parent world rotation `(px, py, pz, pw)` into `out[at..at+3]`.
 */
function composeManifoldWorld(
  px: number, py: number, pz: number, pw: number,
  m: IPlaybackJointManifold,
  phi: number, tau: number,
  out: Float64Array, at: number,
): void {
  let lx: number, ly: number, lz: number, lw: number;
  if (m.dof === 2) {
    const halfPhi: number = phi * 0.5;
    const halfTau: number = tau * 0.5;
    const sp: number = Math.sin(halfPhi);
    const cp: number = Math.cos(halfPhi);
    const st: number = Math.sin(halfTau);
    const ct: number = Math.cos(halfTau);
    const a: number = sp * ct;
    const b: number = cp * st;
    const c: number = sp * st;
    lx = a * m.ux + b * m.vx + c * m.wx;
    ly = a * m.uy + b * m.vy + c * m.wy;
    lz = a * m.uz + b * m.vz + c * m.wz;
    lw = cp * ct;
  } else if (m.dof === 1) {
    const halfPhi: number = phi * 0.5;
    const sp: number = Math.sin(halfPhi);
    lx = sp * m.ux;
    ly = sp * m.uy;
    lz = sp * m.uz;
    lw = Math.cos(halfPhi);
  } else {
    lx = 0;
    ly = 0;
    lz = 0;
    lw = 1;
  }
  if (m.rest !== undefined) {
    const rx: number = m.rest.x;
    const ry: number = m.rest.y;
    const rz: number = m.rest.z;
    const rw: number = m.rest.w;
    const nx: number = rw * lx + rx * lw + ry * lz - rz * ly;
    const ny: number = rw * ly - rx * lz + ry * lw + rz * lx;
    const nz: number = rw * lz + rx * ly - ry * lx + rz * lw;
    const nw: number = rw * lw - rx * lx - ry * ly - rz * lz;
    lx = nx;
    ly = ny;
    lz = nz;
    lw = nw;
  }
  multiplyQuatInto(px, py, pz, pw, lx, ly, lz, lw, out, at);
}
