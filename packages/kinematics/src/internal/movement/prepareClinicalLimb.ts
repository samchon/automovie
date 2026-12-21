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
  const zero = { x: 0, y: 0, z: 0 };
  const first = rest.links[foot.chain[0]!]!;
  const parts = foot.chain.map((id, i) => {
    const { joint, rest: frame } = bones.get(id)!;
    if (joint.type !== "spherical" || joint.limit.type !== "clinical") return null;
    const order = joint.axes.rotationOrder === "flexion-abduction-twist"
      ? ["flexion", "abduction"] as const : ["abduction", "flexion"] as const;
    const range = joint.limit.constraint;
    const axes = order.flatMap((key) => {
      const bounds = range[key];
      if (!bounds || joint.locked?.includes(key) || bounds.min === bounds.max) return [];
      const axis = joint.axes[key];
      return [{ key, axis, turn: Q.prepareAxisAngle(axis), ...bounds }];
    });
    return { id, axes, frame: i ? { position: frame.translation, rotation: frame.rotation } : first };
  });
  if (parts.some((part) => !part)) return null;
  const chain = parts.flatMap((part) => part ? [part] : []);
  const axes = chain.flatMap((part) => part.axes);
  const length = V.distance(first.position, rest.effectors[foot.id]!.position);
  const lateral = rest.effectors[foot.id]!.position.x;
  // Scale the diagonal floor to the squared length of this limb.
  const floor = Number.EPSILON * length * length;
  const solveClinical = (
    point: Vector,
    links: Record<string, Rotation>,
    fixed?: Readonly<Record<string, Rotation>>,
    seed?: number[],
    clinicalAngles?: Record<string, readonly number[]>,
  ) => {
    const angles = seed?.length ? seed.slice() : axes.map(() => 0);
    const pivots: Vector[] = [];
    const directions: Vector[] = [];
    const turns: Record<string, Rotation> = Object.create(null);
    function forward(): Vector {
      let position = zero;
      let rotation = Q.identity();
      let j = 0;
      for (const { id, frame, axes } of chain) {
        position = V.add(position, Q.rotateVector(rotation, frame.position));
        rotation = Q.multiply(rotation, frame.rotation);
        let local = Q.identity();
        // Scapular follow and carpal fold prescribe flexion. The lateral
        // axis is still needed to place the foot across a turning body.
        const flexion = fixed?.[id];
        for (const { key, axis, turn } of axes) {
          const prescribed = key === "flexion" ? flexion : undefined;
          pivots[j] = position;
          directions[j] = prescribed || (flexion && point.x === lateral)
            ? zero : Q.rotateVector(Q.multiply(rotation, local), axis);
          local = Q.multiply(local, prescribed ?? turn(angles[j]!));
          ++j;
        }
        turns[id] = local;
        rotation = Q.multiply(rotation, turns[id]!);
      }
      return V.add(position, Q.rotateVector(rotation, foot.contact.position));
    }
    let end = forward();
    let residual = V.subtract(point, end);
    let squared = V.dot(residual, residual);
    // Primary step uses Chan-Lawrence damped Gauss-Newton with halving line
    // search to follow curved interior limb basins. If clamping near a joint
    // stop stalls backtracking, escalate 3x3 normal damping toward projected
    // steepest descent (Ceres 70d6efc7c7 levenberg_marquardt_strategy.cc:82-95,
    // 158-171; Bertsekas 1999 projected gradient).
    const maxIterations: number = 128;
    const maxLambda: number = 1e16 * Math.max(1, length * length);
    function solveDampedSteps(
      baseColumns: readonly Vector[],
      previous: readonly number[],
      damping: number,
    ): number[] {
      const columns = baseColumns.slice();
      let steps: number[] = [];
      for (;;) {
        let x = { ...zero, x: damping };
        let y = { ...zero, y: damping };
        let z = { ...zero, z: damping };
        for (const v of columns) {
          x = V.addScaled(x, v, v.x);
          y = V.addScaled(y, v, v.y);
          z = V.addScaled(z, v, v.z);
        }
        const a = V.cross(y, z);
        const b = V.cross(z, x);
        const c = V.cross(x, y);
        const det = V.dot(x, a);
        // Detects overflow or numerical collapse in 3x3 normal determinant.
        if (det <= 0 || MathOps.overflowsBinary64(det)) {
          return columns.map(() => 0);
        }
        const direction = V.scale(
          V.addScaled(
            V.addScaled(V.scale(a, residual.x), b, residual.y),
            c,
            residual.z,
          ),
          1 / det,
        );
        let removed = false;
        steps = columns.map((v, j) => {
          const step = V.dot(v, direction) * R.RAD2DEG;
          if (
            (previous[j]! <= axes[j]!.min && step < 0) ||
            (previous[j]! >= axes[j]!.max && step > 0)
          ) {
            columns[j] = zero;
            removed = true;
            return 0;
          }
          return step;
        });
        if (!removed) return steps;
      }
    }
    let lmLambda: number = 0;
    let stagnantCount: number = 0;
    for (let i = 0; i < maxIterations; ++i) {
      if (squared <= floor) break;
      const baseColumns = directions.map((axis, j) =>
        V.cross(axis, V.subtract(end, pivots[j]!)),
      );
      const previous = angles.slice();
      const prevSquared = squared;
      const baseDamping = Math.max(floor, squared);
      let improved = false;
      if (lmLambda === 0) {
        const steps = solveDampedSteps(baseColumns, previous, baseDamping);
        for (let u = 1; u >= 1 / 256; u /= 2) {
          let changed = false;
          for (const [j, { min, max }] of axes.entries()) {
            angles[j] = Math.max(min, Math.min(max, previous[j]! + u * steps[j]!));
            if (angles[j] !== previous[j]) changed = true;
          }
          if (!changed) break;
          const candidate = forward();
          const error = V.subtract(point, candidate);
          const nextSquared = V.dot(error, error);
          if (nextSquared < squared) {
            end = candidate;
            residual = error;
            squared = nextSquared;
            improved = true;
            break;
          }
        }
      }
      if (!improved) {
        for (let j = 0; j < previous.length; ++j) angles[j] = previous[j]!;
        const startLambda =
          lmLambda > 0 ? lmLambda : Math.max(baseDamping * 4, floor * 16);
        for (
          let lambda = startLambda;
          lambda <= maxLambda;
          lambda *= 4
        ) {
          const lmSteps = solveDampedSteps(baseColumns, previous, lambda);
          let changed = false;
          for (const [j, { min, max }] of axes.entries()) {
            angles[j] = Math.max(min, Math.min(max, previous[j]! + lmSteps[j]!));
            if (angles[j] !== previous[j]) changed = true;
          }
          if (!changed) {
            for (let j = 0; j < previous.length; ++j) angles[j] = previous[j]!;
            break;
          }
          const candidate = forward();
          const error = V.subtract(point, candidate);
          const nextSquared = V.dot(error, error);
          if (nextSquared < squared) {
            end = candidate;
            residual = error;
            squared = nextSquared;
            improved = true;
            const nextLambda = nextSquared < 0.5 * prevSquared ? 0 : lambda / 4;
            lmLambda = nextLambda <= baseDamping ? 0 : nextLambda;
            break;
          }
          for (let j = 0; j < previous.length; ++j) angles[j] = previous[j]!;
        }
      }
      if (!improved) {
        end = forward();
        residual = V.subtract(point, end);
        break;
      }
      // Only treat tiny relative progress as unreachable stagnation after
      // elevated LM damping has decayed back to the base Gauss-Newton step,
      // so curved joint-stop valleys are never aborted mid-recovery.
      if (lmLambda === 0 && squared > floor && prevSquared - squared <= 1e-8 * prevSquared) {
        if (++stagnantCount >= 3) break;
      } else {
        stagnantCount = 0;
      }
    }
    if (seed) for (const [i, angle] of angles.entries()) seed[i] = angle;
    if (squared > floor) return residual;
    Object.assign(links, turns);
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
