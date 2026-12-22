import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryChainFitOperations as Fit,
  AutoMovieGeometryChainPlant as Plant,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryDefaultJointAxes,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryKinematicsJointRotation as Joint,
  AutoMovieGeometryMath as MathOps,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as RotationOps,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom, AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone as Bone,
  IAutoMovieBone,
  IAutoMovieCompilerFinding,
  IAutoMovieHumanLimbGoal as Goal,
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePose,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieResolvedBones as Bones,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { prepareLimbIK } from "../limb-ik/prepareLimbIK";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import { prepareArmSwivel } from "./prepareArmSwivel";

interface IFit {
  readonly pose: IAutoMoviePose;
  readonly bones: Bones;
  readonly observation: Reader.ILimb;
}

function decoder(item: IAutoMovieBone, human: boolean) {
  const { bone, rest } = item;
  const axes = item.axes ?? AutoMovieGeometryHumanoidJointAxes[bone] ?? AutoMovieGeometryDefaultJointAxes;
  const basis = AutoMovieHumanoidRestFrame[bone];
  const constraint = item.constraint ?? (human ? AutoMovieHumanDefaultHumanoidRom[bone] : undefined) ?? null;
  const angles = Joint.prepareDecomposeJointRotation(axes, basis, { bone, constraint });
  const scan = constraint && Rom.prepareScanJointRom(bone, constraint);
  const undo = Q.inverse(rest.rotation);
  function admit(joint: IAutoMovieJointPose, limits: Reader.ILimit[], rotation?: Rotation) {
    scan?.(joint, (axis, actual, excess) => limits.push({ joint: bone, axis, requestedDegrees: actual,
      appliedDegrees: actual, actualDegrees: actual, excessDegrees: excess }), rotation);
    return joint;
  }
  return {
    axes, constraint, undo, admit,
    axis: V.scale(axes.flexion, basis?.flexion?.sign ?? 1),
    hinge: !!constraint?.flexion && !constraint.abduction,
    decode(parent: Rotation, world: Rotation, limits: Reader.ILimit[]): IAutoMovieJointPose {
      const rotation = Q.multiply(undo, Q.multiply(Q.inverse(parent), world));
      return admit({ bone, ...angles(rotation) }, limits, rotation);
    },
  };
}

/** Fit the two links, convert to the rig's clinical convention and measure the displayed FK. */
export function prepareLimbFit(rig: IRig, limb: AutoMovieHumanLimb) {
  const resolve = rig.resolve;
  const side = limb === "rightArm" || limb === "rightLeg" ? "right" : "left";
  const arm = limb.endsWith("Arm");
  const upper: Bone = arm ? `${side}UpperArm` : `${side}UpperLeg`;
  const lower: Bone = arm ? `${side}LowerArm` : `${side}LowerLeg`;
  const end: Bone = arm ? `${side}Hand` : `${side}Foot`;
  const first = rig.skeleton?.bones.find((row) => row.bone === upper);
  const second = rig.skeleton?.bones.find((row) => row.bone === lower);
  const tip = rig.skeleton?.bones.find((row) => row.bone === end);
  if (!first || second?.parent !== upper || tip?.parent !== lower || !resolve) return null;
  const a = decoder(first, !!rig.human);
  const b = decoder(second, !!rig.human);
  const c = decoder(tip, !!rig.human);
  // For the canonical forearm the final elbow rotation and the first
  // wrist rotation are coaxial. Factor this turn once, before either ROM
  // scan. This is the coaxial case of Core's prepareSolveProjection
  // (motion-distal-twist, lines 449-503), where the residual wrist twist
  // is the exact solution. Off-axis offsets cannot use this identity.
  const axis = b.axes.twist;
  const wrist = Q.rotateVector(tip.rest.rotation, c.axes.twist);
  const coaxial = Math.sin(Film.FILM_REFINEMENT_ANGLE * Q.DEG2RAD);
  const transfer = arm && b.hinge && b.constraint?.twist && c.constraint?.twist === null &&
    b.axes.twistPlacement === "distal" && b.axes.rotationOrder !== "flexion-abduction-twist" &&
    c.axes.twistPlacement !== "distal" && c.axes.rotationOrder !== "flexion-abduction-twist" &&
    V.length(V.cross(tip.rest.translation, axis)) <= coaxial * V.length(tip.rest.translation) &&
    V.length(V.cross(wrist, axis)) <= coaxial;
  const split = transfer ? Joint.prepareDecomposeJointRotation(c.axes, AutoMovieHumanoidRestFrame[end]) : null;
  const sense = V.dot(wrist, axis) < 0 ? -1 : 1;
  function prepareArm() {
    const skeleton = { ...rig.skeleton!, bones: rig.skeleton!.bones.map((item) =>
      item.bone === upper ? { ...item, constraint: a.constraint } :
      item.bone === lower ? { ...item, constraint: b.constraint } :
      item.bone === end ? { ...item, constraint: c.constraint } : item) };
    const source = { skeleton, topology: K.indexSkeletonTopology(skeleton), chain: { upper, lower, effector: end },
      jointAxes: AutoMovieGeometryHumanoidJointAxes, restFrames: AutoMovieHumanoidRestFrame };
    const constants = Plant.prepareChainConstants(source);
    const anchor = constants?.parent;
    const place = constants && anchor ? Plant.preparePlaceChainPlant(constants) : null;
    return { source, anchor, place, search: prepareArmSwivel() };
  }
  let armRig: ReturnType<typeof prepareArm> | undefined;
  return function fit(
    root: Frame, pose: IAutoMoviePose, bones: Bones,
    goal: Pick<Goal, "point" | "bend" | "rotation" | "contact" | "limits" | "reach">,
    action: string,
    regular: boolean = false,
  ): IAutoMovieResult<IFit, IAutoMovieCompilerFinding, IFit | null> {
    const start = bones[Index[upper]], middle = bones[Index[lower]], finish = bones[Index[end]];
    const parent = first.parent === null ? pose.root?.rotation ?? Q.identity() : bones[Index[first.parent]]?.worldRotation;
    if (!start || !middle || !finish || !parent) return motionFailure("motion.fit", "reference", limb,
      "a complete posed chain", "The limb has an absent joint or parent.");
    const origin = start.worldPosition;
    const inverse = Q.inverse(root.rotation);
    const local = (point: Frame["position"]) => V.subtract(
      Q.rotateVector(inverse, V.subtract(point, root.position)), origin);
    const hinge = b.hinge ? {
      axis: Q.rotateVector(Q.multiply(start.worldRotation, second.rest.rotation), b.axis),
      branch: 1 as const, minimum: -Math.PI, maximum: Math.PI,
    } : undefined;
    const firstLink = V.subtract(middle.worldPosition, origin);
    const secondLink = V.subtract(finish.worldPosition, middle.worldPosition);
    const solver = prepareLimbIK(firstLink, secondLink, hinge);
    const point = local(goal.point);
    // At a reach boundary the entered wrist and elbow may already be
    // the exact requested frames. A straight limb has no unique bend
    // plane there. Keep the observed pose, including its twist, while
    // still admitting joint ranges and measuring every material point.
    const world = Rigid.preparePoint(root);
    const current = solver.success && V.equals(goal.point, world(finish.worldPosition)) &&
      (!goal.rotation || sameTurn(goal.rotation, Q.multiply(root.rotation, finish.worldRotation))) &&
      (V.equals(goal.bend, world(middle.worldPosition)) ||
        // At full extension a pole cannot displace the middle joint.
        // Retain the exact effector attitude instead of reconstructing
        // a singular rotation and introducing twist on locked axes.
        (goal.rotation &&
          V.equals(V.normalize(firstLink), V.normalize(secondLink))));
    const errors: IAutoMovieCompilerFinding[] = [];
    let limits: Reader.ILimit[] = [];
    let joints = new Map(pose.joints.map((joint) => [joint.bone, joint]));
    let swivel: number = 0, branch: number = hinge?.branch ?? 0;
    let updated = pose, posed = bones;
    let admit: (() => void) | undefined;
    const distance: number = regular ? V.length(point) : 0;
    let limited: boolean = !solver.success || !(solver.minimum < distance && distance < solver.maximum);
    if (current && (!regular || limited)) {
      for (const [bone, decoder] of [[upper, a], [lower, b], [end, c]] as const) {
        const joint = joints.get(bone);
        decoder.admit({ bone, flexion: joint?.flexion ?? 0, abduction: joint?.abduction ?? 0,
          twist: joint?.twist ?? 0 }, limits);
      }
    } else {
      const pole = local(goal.bend);
      const solution = solver.success ? solver.solve({ point, pole,
        twistRadians: 0, weight: 1 }) : solver;
      if (!solution.success) return motionFailure("motion.fit", "parameter", solution.type,
        "a finite, nondegenerate limb and pole", "The goal has no resolved bend plane.", [limb, "bend"]);
      const proximal = Q.multiply(solution.upper, start.worldRotation);
      const distal = Q.multiply(Q.multiply(solution.upper, solution.lower), middle.worldRotation);
      const target = goal.rotation && Q.multiply(inverse, goal.rotation);
      joints.set(upper, a.decode(parent, proximal, limits));
      const prior = joints.get(lower);
      if (target && split && solution.hingeDegrees !== undefined && (prior?.abduction ?? 0) === 0) {
        const hand = split(Q.multiply(c.undo, Q.multiply(Q.inverse(distal), target)));
        // The elbow bend is already signed about its clinical axis. Preserve
        // the two locked coordinates exactly, even at 90 degrees of flexion.
        joints.set(lower, b.admit({ bone: lower,
          flexion: MathOps.shortestDegrees((prior?.flexion ?? 0) + solution.hingeDegrees),
          abduction: 0, twist: MathOps.shortestDegrees((prior?.twist ?? 0) + sense * hand.twist),
        }, limits));
        joints.set(end, c.admit({ bone: end, ...hand, twist: 0 }, limits));
      } else {
        joints.set(lower, b.decode(proximal, distal, limits));
        if (target) joints.set(end, c.decode(distal, target, limits));
      }
      let accepted = false;
      // An oblique hinge at extension can put the knee beside the ideal
      // bend plane. Swivel about the achieved ray to keep the foot's lateral
      // axis perpendicular to the shin's forward axis (zero ankle twist),
      // then search bounded knee-pole swivel angles if ROM limits remain active.
      // IK-Geo a3a1675e1f01, matlab/+subproblem/sp_4.m and its setup test.
      if (!arm && rig.human && hinge && target &&
          limits.some((limit) => limit.excessDegrees > Rom.ROM_TOLERANCE)) {
        const ray = V.normalize(solution.end);
        const trySwivel = (degrees: number): boolean => {
          const turn = Q.prepareAxisAngle(ray)(degrees);
          const scan: Reader.ILimit[] = [];
          const thigh = Q.multiply(turn, proximal), shin = Q.multiply(turn, distal);
          const hip = a.decode(parent, thigh, scan);
          const knee = b.decode(thigh, shin, scan);
          const ankle = c.decode(shin, target, scan);
          if (scan.some((limit) => limit.excessDegrees > Rom.ROM_TOLERANCE)) return false;
          joints.set(upper, hip).set(lower, knee).set(end, ankle);
          limits = scan;
          swivel = degrees;
          return true;
        };
        let cleared: boolean = false;
        if (c.constraint?.twist === null) {
          const lateral = Q.rotateVector(target, { x: 1, y: 0, z: 0 });
          const forward = Q.rotateVector(Q.multiply(distal, tip.rest.rotation), { x: 0, y: 0, z: 1 });
          const choices = RotationOps.solveCirclePlane(lateral, forward, ray, 0)
            .sort((x, y) => Math.abs(x) - Math.abs(y));
          for (const radians of choices) {
            if (trySwivel(radians * RotationOps.RAD2DEG)) {
              cleared = true;
              break;
            }
          }
        }
        if (!cleared) {
          const stepDeg: number = 3;
          for (let mag: number = stepDeg; mag <= 45 && !cleared; mag += stepDeg) {
            for (const deg of [mag, -mag]) {
              if (!trySwivel(deg)) continue;
              // Bisect toward zero swivel so the chosen knee plane stays as
              // close as possible to the requested bend pole within ROM.
              let lo: number = 0;
              let hi: number = deg;
              for (let iter: number = 0; iter < 8; ++iter) {
                const mid: number = 0.5 * (lo + hi);
                if (trySwivel(mid)) hi = mid;
                else lo = mid;
              }
              cleared = true;
              break;
            }
          }
        }
      }
      // The pole chooses one point on the elbow circle. If it violates ROM,
      // use Geometry's hinged chain solver (Core 2765abcd37, prepareSolveChainFit)
      // to intersect the shoulder, forearm twist and wrist ranges. Keep the
      // original refusal unless the displayed FK also achieves the hand frame.
      if (arm && hinge && target && solution.reachError <= 0.001 &&
          limits.some((limit) => limit.excessDegrees > Rom.ROM_TOLERANCE)) {
        const { source, anchor, place, search } = armRig ??= prepareArm();
        const aim = V.add(origin, point);
        const bend = V.add(origin, pole);
        const candidate = search(pose, aim, bend, target, () => {
          const workspace = Fit.prepareChainFitWorkspace({
            ...source, pose, bend, effectorRotation: target,
          }, () => bones, undefined, place && anchor ? () => place(bones[Index[anchor]]!) : undefined);
          return Fit.prepareSolveChainFit(workspace)(aim);
        });
        const placed = resolve(candidate.pose);
        const hand = placed[Index[end]]!;
        if (V.distance(hand.worldPosition, aim) <= 0.001 &&
            Q.angle(hand.worldRotation, target) <= Rom.ROM_TOLERANCE * Q.DEG2RAD) {
          const scan: Reader.ILimit[] = [];
          const angles = new Map(candidate.pose.joints.map((joint) => [joint.bone, joint]));
          for (const [bone, reader] of [[upper, a], [lower, b], [end, c]] as const)
            reader.admit(angles.get(bone) ?? { bone, flexion: 0, abduction: 0, twist: 0 }, scan);
          if (!scan.some((limit) => limit.excessDegrees > Rom.ROM_TOLERANCE)) {
            admit = candidate.admit;
            updated = candidate.pose;
            accepted = true;
            posed = placed;
            joints = angles;
            limits = scan;
            swivel = candidate.seed?.swivel ?? 0;
            branch = candidate.seed?.branch ?? 0;
          }
        }
      }
      if (!accepted) {
        updated = { ...pose, joints: [...joints.values()] };
        posed = resolve(updated);
      }
      limited ||= solution.limited || solution.reachError !== 0;
    }
    if (regular && (limited || limits.length))
      errors.push(...motionFailure("motion.fit", "reach", distance, "a regular interior limb solution",
        "The incoming release derivative requires a wrist clear of reach and joint limits.", [limb, "point"]).errors);
    const tipPose = posed[Index[end]]!;
    const actual = Rigid.prepareCompose(root)({ position: tipPose.worldPosition, rotation: tipPose.worldRotation });
    const requested = { position: goal.point, rotation: goal.rotation ?? actual.rotation };
    const contacts: Reader.IGoalContact[] = [];
    function contact(point: Frame["position"], boundMetres: number | null): void {
      const want = Rigid.preparePoint(requested)(point);
      const got = Rigid.preparePoint(actual)(point);
      contacts.push({ requested: want, actual: got, errorMetres: V.distance(want, got), boundMetres });
    }
    const points: { point: Frame["position"]; bound: number | null }[] = [];
    function include(point: Frame["position"], bound: number | null): void {
      const known = points.find(
        (entry) =>
          entry.point.x === point.x &&
          entry.point.y === point.y &&
          entry.point.z === point.z,
      );
      if (!known) points.push({ point, bound });
      else if (bound !== null) known.bound = known.bound === null ? bound : Math.min(known.bound, bound);
    }
    if (goal.contact) include(goal.contact, null);
    for (const limit of goal.limits ?? []) {
      if (limit.bound < 0) return motionFailure("motion.fit",
        "parameter", limb, "a finite nonnegative bound", "Invalid contact limit.", [limb, "limits"]);
      include(limit.contact, limit.bound);
    }
    for (const { point, bound } of points) contact(point, bound);
    const error = V.distance(actual.position, requested.position);
    const observation: Reader.ILimb = {
      limb, action, reach: goal.reach ?? "toward", branch, swivel,
      twist: goal.rotation ? joints.get(lower)?.twist ?? 0 : null, requested, actual, positionErrorMetres: error,
      orientationErrorDegrees: goal.rotation ? Q.angle(actual.rotation, goal.rotation) / Q.DEG2RAD : null,
      contacts, limits,
    };
    const value = { pose: updated, bones: posed, observation };
    if (goal.reach === "exact" && error > 0.001) errors.push(...motionFailure("motion.fit", "reach",
      error * 1000, "at most one millimetre of endpoint error", "The fitted limb misses its target.", [limb, "point"]).errors);
    for (const [i, point] of contacts.entries())
      if (point.boundMetres !== null && point.errorMetres > point.boundMetres)
        errors.push(...motionFailure("motion.fit", "reach", point.errorMetres,
          "a point within its physical bound", "The fitted contact misses its target.", [limb, "contacts", i]).errors);
    for (const limit of limits) if (limit.excessDegrees > Rom.ROM_TOLERANCE)
      errors.push(...motionFailure("motion.fit", "range", limit.excessDegrees, "an admitted joint angle",
        "The fitted joint exceeds its range.", [limb, limit.joint, limit.axis]).errors);
    if (errors.length) return { success: false, value, errors };
    admit?.();
    return { success: true, value };
  };
}

function sameTurn(a: Rotation, b: Rotation): boolean {
  return (a.w === b.w && V.equals(a, b)) ||
    (a.w === -b.w && a.x === -b.x && a.y === -b.y && a.z === -b.z);
}
