import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryPhysics as Geometry,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTwoBoneReachOperations as Triangle,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieFitDigitDescent as Descent,
  IAutoMovieJointPose as Joint,
  IAutoMovieMotionHumanFitGoals as Goals,
  IAutoMovieResolvedBones as Bones,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { ISupportInput } from "../human-support/ISupportInput";
import { supportBalance } from "../human-support/supportBalance";
import { rigSite } from "../performance/retainedRigs";
import type { IStanceTask } from "./IStanceTask";
import { prepareCrossingClearance } from "./prepareCrossingClearance";
import type { prepareStanceJoints } from "./prepareStanceJoints";

const up: Vector = { x: 0, y: 1, z: 0 };
const yaw = Q.prepareAxisAngle(up);
const pitch = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
const roll = Q.prepareAxisAngle({ x: 0, y: 0, z: 1 });
// Convert a unit-normal chord into metres so each film refinement
// (site displacement or angular difference) spends the same error budget.
const precision: number = Film.FILM_REFINEMENT;
const lever: number = precision / (2 * Math.sin(Film.FILM_REFINEMENT_ANGLE * Q.DEG2RAD / 2));

interface IReading extends Descent.IReading {
  readonly root: Frame;
  readonly joints: Joint[];
  readonly bones: Bones;
  readonly outside: number;
  readonly miss: number;
  readonly where: string;
}

// Geometry's projected task descent uses Ceres 70d6efc7c7,
// internal/ceres/levenberg_marquardt_strategy.cc:157-170 and
// levenberg_marquardt_strategy_test.cc:78-111. Use the outer iteration
// budget in include/ceres/solver.h:264. Convergence alone never admits a key.
export function prepareStanceFit(
  input: ISupportInput,
  model: ReturnType<typeof prepareStanceJoints>,
  floor: number,
) {
  const { rig, root } = input;
  const crossing = input.crossing && prepareCrossingClearance(input);
  // A centreline alone discards the lateral extent of a loaded sole
  // or palm. Keep only supporting vertices on the measured contact plane.
  const patches = new Map<string, readonly Vector[]>();
  function supportPatch(name: string): readonly Vector[] {
    const saved = patches.get(name);
    if (saved) return saved;
    const socket = rig.sites.get(name)!;
    const local = Rigid.prepareLocalPoint(socket.frame);
    const shapes = (rig.geometry ?? rig.segments ?? rig.profile)?.segments.find((s) => s.bone === socket.bone)?.shapes;
    const patch: Vector[] = [];
    for (const shape of shapes ?? []) {
      const core = Geometry.modelSolidCore(shape);
      for (const point of core.points) {
        const { x, y, z } = local(point);
        if (Math.abs(y + core.radius) <= precision) patch.push({ x, y: 0, z });
      }
    }
    patches.set(name, patch);
    return patch;
  }
  function site(task: IStanceTask, bones: Bones): Frame {
    return task.shin ? task.shin.read(bones) : rigSite(rig, bones, task.bearing.site)!;
  }
  const descend = K.prepareDescendDigitTasks(model.middle.length, model.project, Rom.ROM_TOLERANCE);
  // A planted point and its normal still permit a turn around the normal.
  // A seat transfer can also release heading while a planted foot pivots.
  const count = model.middle.length;
  const pivot = K.prepareDescendDigitTasks(count + 1, model.project, Rom.ROM_TOLERANCE);
  const soles = model.links.flatMap(({ bone }) => {
    if (bone !== "leftFoot" && bone !== "rightFoot") return [];
    const side = bone === "leftFoot" ? "Left" : "Right";
    return ["heel", "ball", "toe"].map((p) => p + side).filter((name) => rig.sites.has(name));
  });
  return function fit(
    tasks: readonly IStanceTask[], heading: number, preferred: readonly number[],
    prior: readonly number[], entered: boolean, equilibrium: boolean = true, pelvis?: Vector,
    freeHeading = false,
    angles?: readonly Goals.IAngle[],
    atKey = equilibrium,
    interpolated?: Vector,
  ) {
    const pin = tasks.find((t) => t.target && !t.moving && !t.bearing.limb) ??
      tasks.find((t) => t.target && !t.moving);
    const first = (pin ?? tasks[0])!;
    const clearance = crossing?.();
    const transfer = tasks.some((t) => t.tangent);
    const guide = tasks.some((t) => t.tangent && t.tangent !== "relative");
    const bracing = equilibrium && tasks.some((t) => t.tangent === "relative");
    const feet = guide ? tasks.flatMap((t) => t.target && !t.moving && t.bearing.part.endsWith("Foot")
      ? [t.target.position] : []) : [];
    const turn = Q.multiply(root.rotation, yaw(heading));
    const free = soles.filter((name) => !tasks.some((task) => !task.moving && !task.relative &&
      task.bearing.part === (name.endsWith("Left") ? "leftFoot" : "rightFoot")));
    function read(x: readonly number[], interior = false, predicted?: Vector): IReading {
      const joints = model.unpack(x);
      const bones = entered ? input.bones : model.resolve(joints);
      const facing = x[count] ? Q.multiply(turn, yaw(x[count]!)) : turn;
      const rotation = Q.multiply(Q.multiply(facing, pitch(x[0]!)), roll(x[1]!));
      const local = site(first, bones);
      const offset = Q.rotateVector(rotation, local.position);
      const position = predicted ?? (entered ? root.position : pin ? V.subtract(pin.target!.position, offset)
        : { ...root.position, y: floor - offset.y });
      const frame = { position, rotation };
      const world = Rigid.prepareCompose(frame);
      const points: Vector[] = [];
      const primary: number[] = [];
      let miss: number = 0;
      let where: string = "";
      // The included angle is invariant under the common root transform.
      // Use the same angular error budget as the supporting normals.
      for (const angle of angles ?? []) {
        const landmark = (points: Goals.Landmark) => {
          let sum: Vector = { x: 0, y: 0, z: 0 };
          for (const { bone, point } of points) {
            const link = bones[Index[bone]]!;
            sum = V.add(sum, point ? Rigid.preparePoint(Rigid.bone(link))(point) : link.worldPosition);
          }
          return V.scale(sum, 1 / points.length);
        };
        const [a, b, c] = angle.points;
        const origin = landmark(b);
        const firstRay = V.subtract(landmark(a), origin);
        const secondRay = V.subtract(landmark(c), origin);
        const area = V.length(V.cross(firstRay, secondRay));
        const measured = Math.atan2(area, V.dot(firstRay, secondRay));
        const target = angle.degrees;
        const min = (target.type === "exact" ? target.value : target.minimum) * Q.DEG2RAD;
        const max = (target.type === "exact" ? target.value : target.maximum) * Q.DEG2RAD;
        const delta = measured - Math.max(min, Math.min(max, measured));
        const displacement = 2 * lever * Math.sin(delta / 2);
        primary.push(displacement);
        if (!(area > 0)) {
          miss = Infinity;
          where = "coincident or collinear angle landmarks";
        } else if (Math.abs(displacement) > miss) {
          miss = Math.abs(displacement);
          where = "included angle at " + b[0].bone;
        }
      }
      for (const task of tasks) {
        const { bearing, moving, shin, patch, relative } = task;
        const target = relative
          ? world(Rigid.prepareCompose(Rigid.bone(bones[Index[relative.bone]]!))(relative.frame)) : task.target;
        const actual = world(task === first ? local : site(task, bones));
        const goal = target?.position ?? { ...actual.position, y: floor };
        const delta = V.subtract(actual.position, goal);
        primary.push(delta.x, delta.y, delta.z);
        let error = V.length(delta);
        if (!moving || task.tangent) {
          // Grip Z wraps along the cylinder's X axis (transverseWrap).
          // A round handle fixes this line and leaves axial roll free.
          const normal = Q.rotateVector(actual.rotation, bearing.round ? { x: 0, y: 0, z: 1 } : up);
          const face = target ? Q.rotateVector(target.rotation, bearing.round ? { x: 1, y: 0, z: 0 } : up) : up;
          const aligned = bearing.round ? V.dot(normal, face) >= 0 : bearing.grip;
          const angle = V.scale(aligned ? V.subtract(normal, face) : V.add(normal, face), lever);
          primary.push(angle.x, angle.y, angle.z);
          error = Math.max(error, V.length(angle));
          if (task.tangent) {
            const forward = { x: 0, y: 0, z: 1 };
            const tangent = task.tangent === "relative" ? Q.rotateVector(target!.rotation, forward) : task.tangent;
            const drift = V.scale(V.subtract(Q.rotateVector(actual.rotation, forward), tangent), lever);
            primary.push(drift.x, drift.y, drift.z);
            error = Math.max(error, V.length(drift));
          }
          if (!relative && !moving && !bearing.grip) points.push(goal);
          if (equilibrium && !relative && !moving && !bracing && !crossing &&
              (bearing.site.startsWith("palm") || bearing.part.endsWith("Foot") && bearing.support?.kind === "ground")) {
            for (const p of supportPatch(bearing.site)) {
              const offset = Q.rotateVector(actual.rotation, p);
              if (Math.abs(V.dot(offset, face)) <= precision) points.push(V.add(goal, offset));
            }
          }
          if (shin) {
            // Even a small tilt can put a different solid below the
            // retained feature. Check the actual minimum at every fit.
            const gap = shin.lowest(actual) - goal.y;
            primary.push(gap);
            error = Math.max(error, Math.abs(gap));
            const place = Rigid.preparePoint(actual);
            for (const [i, offset] of shin.patch.entries()) {
              const p = place(offset);
              const fixed = patch?.[i] ?? { ...p, y: goal.y };
              const drift = V.subtract(p, fixed);
              primary.push(drift.x, drift.y, drift.z);
              error = Math.max(error, V.length(drift));
              points.push(fixed);
            }
          }
          if (!relative && !moving && (bearing.part === "leftFoot" || bearing.part === "rightFoot")) {
            const side: string = bearing.part === "leftFoot" ? "Left" : "Right";
            // The heel and ball share the sole datum. The terminal toe
            // can sit above it. A raised toe supplies no bearing area.
            for (const prefix of ["heel", "ball", "toe"]) {
              const socket = rigSite(rig, bones, prefix + side);
              if (!socket) continue;
              const p = world(socket).position;
              const gap = V.dot(V.subtract(p, goal), face);
              // A toe-tip bearing permits a raised heel. A sole bearing
              // still requires its heel on the supporting plane.
              const flat = prefix === "heel" && !bearing.site.startsWith("toe");
              const residual = flat ? gap : Math.min(0, gap);
              primary.push(residual);
              error = Math.max(error, Math.abs(residual));
              if (flat || Math.abs(gap) <= precision) points.push(p);
            }
            if (bearing.site.startsWith("toe")) {
              let half = (rig.measures?.get("footBreadth") ?? 0) / 2;
              if (!(half > 0)) {
                const toeBone = bearing.part === "leftFoot" ? "leftToes" : "rightToes";
                const segs = (rig.geometry ?? rig.segments ?? rig.profile)?.segments;
                for (const boneName of [toeBone, bearing.part] as const) {
                  const shapes = segs?.find((s) => s.bone === boneName)?.shapes;
                  for (const shape of shapes ?? []) {
                    const core = Geometry.modelSolidCore(shape);
                    let lateral = core.radius;
                    for (const p of core.points) lateral = Math.max(lateral, Math.abs(p.x) + core.radius);
                    if (lateral > half) half = lateral;
                  }
                }
              }
              if (half > 0) {
                const sideAxis = Q.rotateVector(actual.rotation, { x: 1, y: 0, z: 0 });
                const horiz = Math.hypot(sideAxis.x, sideAxis.z);
                if (horiz > 1e-6) {
                  const dx = (sideAxis.x / horiz) * half;
                  const dz = (sideAxis.z / horiz) * half;
                  points.push({ x: goal.x + dx, y: goal.y, z: goal.z + dz },
                    { x: goal.x - dx, y: goal.y, z: goal.z - dz });
                }
              }
            }
          }
        }
        if (error > miss) {
          miss = error;
          where = bearing.site;
        }
      }
      // Releasing a foot removes its load and pin, never the floor.
      for (const name of free) {
        const point = world(rigSite(rig, bones, name)!).position;
        const penetration = Math.max(0, floor - point.y);
        primary.push(penetration);
        if (penetration > miss) {
          miss = penetration;
          where = name;
        }
      }
      // A lifted leg can satisfy the same target by thrusting the
      // pelvis past its fixed foot. Keep the hips on the transfer chord.
      if (pelvis) {
        const actual = world(Rigid.bone(bones[Index.hips]!)).position;
        primary.push(actual.x - pelvis.x, actual.z - pelvis.z);
      }
      // A palm on the front of a thigh can be reached by bending
      // forward. Avoid winding the spine into the free arm.
      if (bracing) for (const { bone, active, from } of model.links) {
        if (bone !== "spine" && bone !== "chest") continue;
        for (const [i, axis] of active.entries())
          if (axis !== "flexion") primary.push((x[from + i]! - preferred[from + i]!) * Q.DEG2RAD * lever);
      }
      if (clearance) for (const gap of clearance.active.values()) {
        const error = gap(frame, bones);
        primary.push(error);
        if (error > miss) {
          miss = error;
          where = "crossing clearance";
        }
      }
      const outside: number = equilibrium ? supportBalance(rig, frame, bones, points,
        guide ? { residual: primary, feet } : undefined,
        interior ? { margin: precision, residual: primary } : undefined) ?? Infinity : 0;
      primary.push(outside);
      return { primary, secondary: x.map((value, i) => (value - (preferred[i] ?? 0)) * Q.DEG2RAD * lever),
        root: frame, joints, bones, outside, miss, where };
    }
    function valid(r: IReading): boolean {
      return r.outside === 0 && r.miss <= precision && Number.isFinite(Math.hypot(...r.primary)) &&
        model.valid(r.joints);
    }
    // Test the actual spline before pinning its first contact again.
    // A different pin at a handoff otherwise shifts an admissible root
    // on every subdivision, even in the limit of a vanishing interval.
    if (interpolated && !clearance && !pelvis) {
      const predicted = read(preferred, false, interpolated);
      if (valid(predicted)) return { ...predicted, x: preferred, heading, accepted: true };
    }
    // A feasible preferred posture has zero secondary cost. In particular
    // a stationary hold needs no Jacobian and no iterative fit.
    let x = entered ? preferred : model.project(preferred);
    let result = read(x);
    // A bent knee and a planted foot share the same chain. Accepting a
    // predictor at the film threshold while solving its neighbours to a
    // quarter of it creates a speed spike on the planted foot.
    const tolerance = transfer ? precision / 4 : precision;
    const refine = !equilibrium && transfer && result.miss > tolerance && tasks.some((task) => task.shin);
    if (!entered && (!valid(result) || refine)) {
      const seeds: (readonly number[])[] = [];
      if (atKey) {
        if (tasks.some((t) => t.relative || t.shin?.flexion || t.tangent ||
            (!crossing && Math.abs(preferred[0]!) >= 90 && t.bearing.site.startsWith("palm"))))
          seeds.push(x);
        // At full extension a knee has zero derivative along the leg.
        // Solve the sagittal triangle to the lifted socket. Removing
        // its horizontal travel would seed a vertical lift even when
        // the leg has to swing behind the hip.
        for (const task of tasks) {
          if (!task.moving || !task.target) continue;
          const side = task.bearing.part === "leftFoot" ? "left" : task.bearing.part === "rightFoot" ? "right" : null;
          if (!side) continue;
          const hip = input.bones[Index[`${side}UpperLeg` as const]];
          const knee = input.bones[Index[`${side}LowerLeg` as const]];
          const ankle = input.bones[Index[`${side}Foot` as const]];
          if (!hip || !knee || !ankle) continue;
          const a: number = V.distance(hip.worldPosition, knee.worldPosition);
          const b: number = V.distance(knee.worldPosition, ankle.worldPosition);
          const local = rigSite(rig, input.bones, task.bearing.site)!;
          const shift = V.subtract(Rigid.prepareLocalPoint(root)(task.target.position), local.position);
          const down: number = a + b - shift.y;
          const length: number = Math.hypot(down, shift.z);
          if (!(a > 0 && b > 0 && Number.isFinite(a + b) && Math.abs(a - b) < length && length < a + b)) continue;
          const { lift, bend } = Triangle.prepareSolveTwoBoneIK(a, b)(length);
          const flexion: number = lift + Math.atan2(shift.z, down) / Q.DEG2RAD;
          const seed: number[] = [...prior];
          for (const { bone, active, from } of model.links) {
            if (active[0] !== "flexion") continue;
            if (bone === side + "UpperLeg") seed[from] = flexion;
            if (bone === side + "LowerLeg") seed[from] = 180 - bend;
            if (bone === side + "Foot") seed[from] = 180 - bend - flexion;
          }
          seeds.push(model.project(seed));
        }
        seeds.push(prior, model.middle, x);
      } else seeds.push(x);
      for (const [i, seed] of seeds.entries()) {
        if (seeds.slice(0, i).some((s) => s.every((value, j) => value === seed[j]))) continue;
        const swivel = freeHeading && tasks.some((task) => task.bearing.pivot);
        const solve = swivel ? pivot : descend;
        const attempt = solve({ start: swivel ? [...seed, 0] : seed, read: atKey ? read : (x) => ({
          primary: read(x).primary, secondary: [],
        }), secondaryAfterPrimary: true, stopAtTolerance: !atKey || transfer,
          tolerance: () => tolerance, maxIterations: 50, skipFinalJacobian: true });
        const candidate = read(attempt.values);
        if (candidate.outside > 0 && candidate.outside <= precision && candidate.miss <= precision) {
          // A metric tolerance is insufficient to establish inclusion.
          // Continue toward the interior by one refinement before admission.
          const inset = solve({ start: attempt.values, read: (v) => ({
            primary: read(v, true).primary, secondary: [],
          }), stopAtTolerance: true, tolerance: () => precision / 2, maxIterations: 50, skipFinalJacobian: true });
          const corrected = read(inset.values);
          if (valid(corrected)) {
            result = corrected;
            x = inset.values;
            break;
          }
        }
        const accepted = valid(candidate);
        if (accepted || Math.hypot(...candidate.primary) < Math.hypot(...result.primary)) {
          result = candidate;
          x = attempt.values;
        }
        if (accepted) break;
      }
    }
    if (atKey && !entered && !valid(result) && Number.isFinite(result.miss + result.outside)) {
      // A clinical reporting increment is coarser than a numerical
      // convergence test. Finish the primary task from the best seed
      // using Ceres 70d6efc7c756 solver.h:317-319 and
      // trust_region_minimizer.cc:725-742. Bound the Euclidean step
      // via its largest coordinate. Leave admission unchanged.
      const relative = 1e-8;
      const step = relative * (Math.hypot(...x) + relative) / Math.sqrt(x.length);
      const solve = x.length === count ? descend : pivot;
      const retry = solve({ start: x, read: (v) => ({
        primary: read(v, result.outside > 0).primary, secondary: [],
      }), convergenceStep: () => step, tolerance: () => tolerance, maxIterations: 50, skipFinalJacobian: true });
      const corrected = read(retry.values);
      if (valid(corrected) || Math.hypot(...corrected.primary) < Math.hypot(...result.primary)) {
        x = retry.values;
        result = corrected;
      }
    }
    while (clearance && valid(result)) {
      const violated = clearance.inspect(result.root, result.bones);
      if (violated === undefined) return { ...result, where: "crossing geometry", x, heading, accepted: false };
      if (!violated) break;
      if (entered) return { ...read(x), x, heading, accepted: false };
      const correct = freeHeading ? pivot : descend;
      const correction = correct({ start: freeHeading && x.length === count ? [...x, 0] : x, read: (v) => ({
        primary: read(v, equilibrium).primary, secondary: [],
      }), stopAtTolerance: true, tolerance: () => precision / 2, maxIterations: 50, skipFinalJacobian: true });
      x = correction.values;
      result = read(x);
    }
    return { ...result, x: x.length === count ? x : x.slice(0, count),
      heading: heading + (x[count] ?? 0), accepted: valid(result) };
  };
}
