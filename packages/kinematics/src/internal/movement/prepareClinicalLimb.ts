import {
  AutoMovieGeometryMath as MathOps,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as R,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieEffector,
  IAutoMovieEntity,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

// The two-bar solution can rotate a locked axis or leave a folded limb
// outside its annulus. Solve only the declared axes of the whole chain.
// Buss, Introduction to Inverse Kinematics, section 6, eq. 11:
// delta = J^T (J J^T + lambda^2 I)^-1 e. Remove outward steps at stops.
export function prepareClinicalLimb(
  entity: IAutoMovieEntity,
  rest: IAutoMovieEntity.IPosed,
  foot: IAutoMovieEffector,
) {
  const bones = new Map(entity.rig.bones.map((row) => [row.bone, row]));
  const first = rest.links[foot.chain[0]!]!;
  const parts = foot.chain.map((id, i) => {
    const { joint, rest: frame } = bones.get(id)!;
    if (joint.type !== "spherical" || joint.limit.type !== "clinical")
      return null;
    const order = joint.axes.rotationOrder === "flexion-abduction-twist"
      ? ["flexion", "abduction"] as const
      : ["abduction", "flexion"] as const;
    const range = joint.limit.constraint;
    const axes = order.flatMap((key) => {
      const bounds = range[key];
      if (!bounds || joint.locked?.includes(key) || bounds.min === bounds.max)
        return [];
      const axis = joint.axes[key];
      return [{ key, axis, turn: Q.prepareAxisAngle(axis), ...bounds }];
    });
    return {
      id,
      axes,
      frame: i
        ? { position: frame.translation, rotation: frame.rotation }
        : first,
    };
  });
  if (parts.some((part) => !part)) return null;
  const chain = parts.flatMap((part) => part ? [part] : []);
  const axes = chain.flatMap((part) => part.axes);
  const length = V.distance(first.position, rest.effectors[foot.id]!.position);
  const lateral = rest.effectors[foot.id]!.position.x;
  // Scale the diagonal floor to the squared length of this limb.
  const floor = Number.EPSILON * length * length;
  const contactX = foot.contact.position.x;
  const contactY = foot.contact.position.y;
  const contactZ = foot.contact.position.z;
  const halfDeg2Rad = 0.5 * Q.DEG2RAD;
  const rad2Deg = R.RAD2DEG;
  const dofCount = axes.length;
  const axisMin = new Float64Array(dofCount);
  const axisMax = new Float64Array(dofCount);
  for (let i = 0; i < dofCount; ++i) {
    axisMin[i] = axes[i]!.min;
    axisMax[i] = axes[i]!.max;
  }

  const solveClinical = (
    point: Vector,
    links: Record<string, Rotation>,
    fixed?: Readonly<Record<string, Rotation>>,
    seed?: number[],
    clinicalAngles?: Record<string, readonly number[]>,
  ) => {
    const angles = new Float64Array(dofCount);
    if (seed?.length) {
      for (let i = 0; i < dofCount; ++i) angles[i] = seed[i]!;
    }
    const previous = new Float64Array(dofCount);
    const pivotX = new Float64Array(dofCount);
    const pivotY = new Float64Array(dofCount);
    const pivotZ = new Float64Array(dofCount);
    const dirX = new Float64Array(dofCount);
    const dirY = new Float64Array(dofCount);
    const dirZ = new Float64Array(dofCount);
    const baseColX = new Float64Array(dofCount);
    const baseColY = new Float64Array(dofCount);
    const baseColZ = new Float64Array(dofCount);
    const colX = new Float64Array(dofCount);
    const colY = new Float64Array(dofCount);
    const colZ = new Float64Array(dofCount);
    const stepsBuf = new Float64Array(dofCount);
    const turnX = new Float64Array(chain.length);
    const turnY = new Float64Array(chain.length);
    const turnZ = new Float64Array(chain.length);
    const turnW = new Float64Array(chain.length);
    let endX = 0, endY = 0, endZ = 0;
    const ptX = point.x, ptY = point.y, ptZ = point.z;

    function forward(): void {
      let px = 0, py = 0, pz = 0;
      let qx = 0, qy = 0, qz = 0, qw = 1;
      let j = 0;
      for (let c = 0; c < chain.length; ++c) {
        const part = chain[c]!;
        const fPos = part.frame.position;
        const fRot = part.frame.rotation;
        const fx = fPos.x, fy = fPos.y, fz = fPos.z;
        // p += rotate(q, fPos)
        let tx = 2 * (qy * fz - qz * fy);
        let ty = 2 * (qz * fx - qx * fz);
        let tz = 2 * (qx * fy - qy * fx);
        px += fx + qw * tx + (qy * tz - qz * ty);
        py += fy + qw * ty + (qz * tx - qx * tz);
        pz += fz + qw * tz + (qx * ty - qy * tx);
        // q = q * fRot
        const rx = fRot.x, ry = fRot.y, rz = fRot.z, rw = fRot.w;
        const nqx = qw * rx + qx * rw + qy * rz - qz * ry;
        const nqy = qw * ry - qx * rz + qy * rw + qz * rx;
        const nqz = qw * rz + qx * ry - qy * rx + qz * rw;
        const nqw = qw * rw - qx * rx - qy * ry - qz * rz;
        qx = nqx;
        qy = nqy;
        qz = nqz;
        qw = nqw;

        let lx = 0, ly = 0, lz = 0, lw = 1;
        const flexion = fixed?.[part.id];
        const partAxes = part.axes;
        for (let aIdx = 0; aIdx < partAxes.length; ++aIdx) {
          const ax = partAxes[aIdx]!;
          const prescribed = ax.key === "flexion" ? flexion : undefined;
          pivotX[j] = px;
          pivotY[j] = py;
          pivotZ[j] = pz;
          if (prescribed || (flexion && ptX === lateral)) {
            dirX[j] = 0;
            dirY[j] = 0;
            dirZ[j] = 0;
          } else {
            // curQ = q * local
            const cx = qw * lx + qx * lw + qy * lz - qz * ly;
            const cy = qw * ly - qx * lz + qy * lw + qz * lx;
            const cz = qw * lz + qx * ly - qy * lx + qz * lw;
            const cw = qw * lw - qx * lx - qy * ly - qz * lz;
            const ux = ax.axis.x, uy = ax.axis.y, uz = ax.axis.z;
            tx = 2 * (cy * uz - cz * uy);
            ty = 2 * (cz * ux - cx * uz);
            tz = 2 * (cx * uy - cy * ux);
            dirX[j] = ux + cw * tx + (cy * tz - cz * ty);
            dirY[j] = uy + cw * ty + (cz * tx - cx * tz);
            dirZ[j] = uz + cw * tz + (cx * ty - cy * tx);
          }
          let sx: number, sy: number, sz: number, sw: number;
          if (prescribed) {
            sx =
              prescribed.x;
            sy =
              prescribed.y;
            sz =
              prescribed.z;
            sw =
              prescribed.w;
          } else {
            const half = angles[j]! * halfDeg2Rad;
            const s = Math.sin(half);
            sx =
              ax.axis.x * s;
            sy =
              ax.axis.y * s;
            sz =
              ax.axis.z * s;
            sw =
              Math.cos(half);
          }
          const nlx = lw * sx + lx * sw + ly * sz - lz * sy;
          const nly = lw * sy - lx * sz + ly * sw + lz * sx;
          const nlz = lw * sz + lx * sy - ly * sx + lz * sw;
          const nlw = lw * sw - lx * sx - ly * sy - lz * sz;
          lx = nlx;
          ly = nly;
          lz = nlz;
          lw = nlw;
          ++j;
        }
        turnX[c] = lx;
        turnY[c] = ly;
        turnZ[c] = lz;
        turnW[c] = lw;
        const fqx = qw * lx + qx * lw + qy * lz - qz * ly;
        const fqy = qw * ly - qx * lz + qy * lw + qz * lx;
        const fqz = qw * lz + qx * ly - qy * lx + qz * lw;
        const fqw = qw * lw - qx * lx - qy * ly - qz * lz;
        qx = fqx;
        qy = fqy;
        qz = fqz;
        qw = fqw;
      }
      const tx = 2 * (qy * contactZ - qz * contactY);
      const ty = 2 * (qz * contactX - qx * contactZ);
      const tz = 2 * (qx * contactY - qy * contactX);
      endX = px + contactX + qw * tx + (qy * tz - qz * ty);
      endY = py + contactY + qw * ty + (qz * tx - qx * tz);
      endZ = pz + contactZ + qw * tz + (qx * ty - qy * tx);
    }

    forward();
    let resX = ptX - endX;
    let resY = ptY - endY;
    let resZ = ptZ - endZ;
    let squared = resX * resX + resY * resY + resZ * resZ;
    const maxIterations: number = 128;
    const maxLambda: number = 1e16 * Math.max(1, length * length);

    function solveDampedSteps(damping: number): void {
      for (let j = 0; j < dofCount; ++j) {
        colX[j] = baseColX[j]!;
        colY[j] = baseColY[j]!;
        colZ[j] = baseColZ[j]!;
      }
      for (;;) {
        let xx = damping, xy = 0, xz = 0;
        let yx = 0, yy = damping, yz = 0;
        let zx = 0, zy = 0, zz = damping;
        for (let j = 0; j < dofCount; ++j) {
          const vx = colX[j]!, vy = colY[j]!, vz = colZ[j]!;
          xx += vx * vx;
          xy += vy * vx;
          xz += vz * vx;
          yx += vx * vy;
          yy += vy * vy;
          yz += vz * vy;
          zx += vx * vz;
          zy += vy * vz;
          zz += vz * vz;
        }
        const ax = yy * zz - yz * zy;
        const ay = yz * zx - yx * zz;
        const az = yx * zy - yy * zx;
        const bx = zy * xz - zz * xy;
        const by = zz * xx - zx * xz;
        const bz = zx * xy - zy * xx;
        const cx = xy * yz - xz * yy;
        const cy = xz * yx - xx * yz;
        const cz = xx * yy - xy * yx;
        const det = xx * ax + xy * ay + xz * az;
        // Detects overflow or numerical collapse in 3x3 normal determinant.
        if (det <= 0 || MathOps.overflowsBinary64(det)) {
          stepsBuf.fill(0);
          return;
        }
        const invDet = 1 / det;
        const dX = (ax * resX + bx * resY + cx * resZ) * invDet;
        const dY = (ay * resX + by * resY + cy * resZ) * invDet;
        const dZ = (az * resX + bz * resY + cz * resZ) * invDet;
        let removed = false;
        for (let j = 0; j < dofCount; ++j) {
          const step = (colX[j]! * dX +
            colY[j]! * dY +
            colZ[j]! * dZ) *
            rad2Deg;
          const prev = previous[j]!;
          if (
            (prev <= axisMin[j]! &&
            step < 0) ||
            (prev >= axisMax[j]! &&
            step > 0)
          ) {
            colX[j] = 0;
            colY[j] = 0;
            colZ[j] = 0;
            stepsBuf[j] = 0;
            removed = true;
          } else {
            stepsBuf[j] = step;
          }
        }
        if (!removed) return;
      }
    }

    let lmLambda: number = 0;
    for (let i = 0; i < maxIterations; ++i) {
      if (squared <= floor) break;
      for (let j = 0; j < dofCount; ++j) {
        const dx = endX - pivotX[j]!;
        const dy = endY - pivotY[j]!;
        const dz = endZ - pivotZ[j]!;
        const ax = dirX[j]!, ay = dirY[j]!, az = dirZ[j]!;
        baseColX[j] = ay * dz - az * dy;
        baseColY[j] = az * dx - ax * dz;
        baseColZ[j] = ax * dy - ay * dx;
        previous[j] = angles[j]!;
      }
      const prevSquared = squared;
      const baseDamping = Math.max(floor, squared);
      let improved = false;
      if (lmLambda === 0) {
        solveDampedSteps(baseDamping);
        for (let u = 1; u >= 1 / 8; u /= 2) {
          let changed = false;
          for (let j = 0; j < dofCount; ++j) {
            const prev = previous[j]!;
            const next = Math.max(
              axisMin[j]!,
              Math.min(axisMax[j]!, prev + u * stepsBuf[j]!),
            );
            angles[j] = next;
            if (next !== prev) changed = true;
          }
          if (!changed) break;
          forward();
          const ex = ptX - endX, ey = ptY - endY, ez = ptZ - endZ;
          const nextSquared = ex * ex + ey * ey + ez * ez;
          if (nextSquared < squared) {
            resX = ex;
            resY = ey;
            resZ = ez;
            squared = nextSquared;
            improved = true;
            break;
          }
        }
      }
      if (!improved) {
        for (let j = 0; j < dofCount; ++j) angles[j] = previous[j]!;
        const startLambda =
          lmLambda > 0 ? lmLambda : Math.max(baseDamping * 4, floor * 16);
        for (let lambda = startLambda; lambda <= maxLambda; lambda *= 4) {
          solveDampedSteps(lambda);
          let changed = false;
          for (let j = 0; j < dofCount; ++j) {
            const prev = previous[j]!;
            const next = Math.max(
              axisMin[j]!,
              Math.min(axisMax[j]!, prev + stepsBuf[j]!),
            );
            angles[j] = next;
            if (next !== prev) changed = true;
          }
          if (!changed) {
            for (let j = 0; j < dofCount; ++j) angles[j] = previous[j]!;
            break;
          }
          forward();
          const ex = ptX - endX, ey = ptY - endY, ez = ptZ - endZ;
          const nextSquared = ex * ex + ey * ey + ez * ez;
          if (nextSquared < squared) {
            resX = ex;
            resY = ey;
            resZ = ez;
            squared = nextSquared;
            improved = true;
            const nextLambda = nextSquared < 0.5 * prevSquared ? 0 : lambda / 4;
            lmLambda = nextLambda <= baseDamping ? 0 : nextLambda;
            break;
          }
          for (let j = 0; j < dofCount; ++j) angles[j] = previous[j]!;
        }
      }
      if (!improved) {
        forward();
        resX = ptX - endX;
        resY = ptY - endY;
        resZ = ptZ - endZ;
        break;
      }
      if (squared > floor && prevSquared - squared <= 1e-8 * prevSquared) {
        break;
      }
    }
    if (seed) for (let i = 0; i < dofCount; ++i) seed[i] = angles[i]!;
    if (squared > floor) return { x: resX, y: resY, z: resZ };
    for (let c = 0; c < chain.length; ++c) {
      links[chain[c]!.id] =
        { x: turnX[c]!, y: turnY[c]!, z: turnZ[c]!, w: turnW[c]! };
    }
    if (clinicalAngles) {
      let j = 0;
      for (const { id, axes: boneAxes } of chain) {
        const prescribed = fixed?.[id];
        if (!prescribed) {
          const vals: number[] = new Array<number>(boneAxes.length);
          for (let k = 0; k < boneAxes.length; ++k) vals[k] = angles[j + k]!;
          clinicalAngles[id] = vals;
        }
        j += boneAxes.length;
      }
    }
    return null;
  };
  return Object.assign(solveClinical, {
    chainSpec: chain.map(({ id, axes: boneAxes }) => ({
      id,
      turns: boneAxes.map(({ turn }) => turn),
    })),
  });
}
