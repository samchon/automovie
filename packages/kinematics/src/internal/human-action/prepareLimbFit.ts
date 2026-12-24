import {
  AutoMovieGeometryDefaultJointAxes,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryChainFitOperations as Fit,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryKinematicsJointRotation as Joint,
  AutoMovieGeometryMath as MathOps,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import {
  AutoMovieHumanDefaultHumanoidRom,
  AutoMovieHumanoidRestFrame,
} from "@automovie/human";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone as Bone,
  IAutoMovieResolvedBones as Bones,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieHumanLimbGoal as Goal,
  IAutoMovieBone,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieQuaternion as Rotation,
} from "@automovie/interface";

import { prepareLimbIK } from "../limb-ik/prepareLimbIK";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";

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
  if (!first || second?.parent !== upper || tip?.parent !== lower || !resolve)
    return null;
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
  const split = transfer
    ? Joint.prepareDecomposeJointRotation(
        c.axes,
        AutoMovieHumanoidRestFrame[end],
      )
    : null;
  const sense = V.dot(wrist, axis) < 0 ? -1 : 1;
  const joint = (item: IAutoMovieBone, reader: ReturnType<typeof decoder>) => ({
    bone: item.bone,
    axes: reader.axes,
    frame: AutoMovieHumanoidRestFrame[item.bone],
    constraint: reader.constraint,
    rest: item.rest.rotation,
  });
  const chain = {
    upper: joint(first, a),
    lower: joint(second, b),
    hand: joint(tip, c),
  };
  const plain = Fit.prepareArmSwivelArcs({ ...chain, carry: null });
  const swivels = transfer
    ? Fit.prepareArmSwivelArcs({ ...chain, carry: sense })
    : plain;
  return Object.assign(function fit(
    root: Frame, pose0: IAutoMoviePose, bones: Bones,
    goal: Pick<Goal, "point" | "bend" | "rotation" | "contact" | "limits" | "reach">,
    action: string,
    regular: boolean = false,
  ): IAutoMovieResult<IFit, IAutoMovieCompilerFinding, IFit | null> {
    const start = bones[Index[upper]], middle = bones[Index[lower]], finish = bones[Index[end]];
    const parent = first.parent === null ? (pose0.root?.rotation ?? Q.identity()) : bones[Index[first.parent]]?.worldRotation;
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
    const joints = new Map(pose0.joints.map((joint) => [joint.bone, joint]));
    let swivel: number = 0;
    let key: Fit.IArmSwivelKey | null = null;
    const target = goal.rotation && Q.multiply(inverse, goal.rotation);
    let updated = pose0, posed = bones;
    const distance: number = regular ? V.length(point) : 0;
    let limited: boolean = !solver.success || !(solver.minimum < distance && distance < solver.maximum);
    if (current && (!regular || limited)) {
      for (const [bone, decoder] of [[upper, a], [lower, b], [end, c]] as const) {
        const joint = joints.get(bone);
        decoder.admit({ bone, flexion: joint?.flexion ?? 0, abduction: joint?.abduction ?? 0,
          twist: joint?.twist ?? 0 }, limits);
      }
      const chord = V.subtract(finish.worldPosition, origin);
      if (V.length(chord) > 0) key = { parent, upper: start.worldRotation, lower: middle.worldRotation,
        axis: V.normalize(chord), hand: target ?? null };
    } else {
      const pole = local(goal.bend);
      const solution = solver.success ? solver.solve({ point, pole,
        twistRadians: 0, weight: 1 }) : solver;
      if (!solution.success) return motionFailure("motion.fit", "parameter", solution.type,
        "a finite, nondegenerate limb and pole", "The goal has no resolved bend plane.", [limb, "bend"]);
      const prior = joints.get(lower);
      // The elbow bend is already signed about its clinical axis. Preserve
      // the two locked coordinates exactly, even at 90 degrees of flexion.
      const flexion = solution.hingeDegrees !== undefined && Math.abs(prior?.abduction ?? 0) <= ROUNDING
        ? MathOps.shortestDegrees((prior?.flexion ?? 0) + solution.hingeDegrees) : undefined;
      function pose(proximal: Rotation, distal: Rotation): void {
        limits = [];
        joints.set(upper, a.decode(parent!, proximal, limits));
        if (target && split && flexion !== undefined) {
          const hand = split(Q.multiply(c.undo, Q.multiply(Q.inverse(distal), target)));
          joints.set(lower, b.admit({ bone: lower, flexion, abduction: 0,
            twist: MathOps.shortestDegrees((prior?.twist ?? 0) + sense * hand.twist) }, limits));
          joints.set(end, c.admit({ bone: end, ...hand, twist: 0 }, limits));
        } else {
          joints.set(lower, b.decode(proximal, distal, limits));
          if (target) joints.set(end, c.decode(distal, target, limits));
        }
      }
      const proximal = Q.multiply(solution.upper, start.worldRotation);
      const distal = Q.multiply(Q.multiply(solution.upper, solution.lower), middle.worldRotation);
      pose(proximal, distal);
      // The pole chooses one point on the circle of the elbow or knee. Where a
      // joint leaves its range there, take the nearest swivel that keeps every
      // joint within its range. Where none does, the refusal measures the bend
      // that the goal asked for.
      const ray = V.normalize(solution.end);
      key = { parent, upper: proximal, lower: distal, axis: ray, hand: target ?? null };
      if (limits.some((limit) => limit.excessDegrees > Rom.ROM_TOLERANCE)) {
        const nearest = nearestSwivel((flexion === undefined ? plain : swivels)(key));
        if (nearest !== 0) {
          const turn = Q.prepareAxisAngle(ray)(nearest);
          pose(Q.multiply(turn, proximal), Q.multiply(turn, distal));
          swivel = nearest;
        }
      }
      updated = { ...pose0, joints: [...joints.values()] };
      posed = resolve(updated);
      limited ||= solution.limited || solution.reachError !== 0;
    }
    if (regular && (limited || limits.length))
      errors.push(...motionFailure("motion.fit", "reach", distance, "a regular interior limb solution",
        "The incoming release derivative requires a wrist clear of reach and joint limits.", [limb, "point"]).errors);
    const tipPose = posed[Index[end]]!;
    const actual = Rigid.prepareCompose(root)({ position: tipPose.worldPosition, rotation: tipPose.worldRotation });
    const requested = { position: goal.point, rotation: goal.rotation ?? actual.rotation };
    const contacts: Reader.IGoalContact[] = [];
    function contact(
      point: Frame["position"],
      boundMetres: number | null,
    ): void {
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
      else if (bound !== null)
        known.bound = known.bound === null ? bound : Math.min(known.bound, bound);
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
      limb, action, reach: goal.reach ?? "toward", branch: hinge?.branch ?? 0, swivel,
      twist: goal.rotation ? (joints.get(lower)?.twist ?? 0) : null, requested, actual, positionErrorMetres: error,
      orientationErrorDegrees: goal.rotation ? Q.angle(actual.rotation, goal.rotation) / Q.DEG2RAD : null,
      contacts, limits,
    };
    const value: IFit = { pose: updated, bones: posed, observation, key };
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
    return { success: true, value };
  }, {
    /** The swivels that keep every joint within its range, measured from the key's bend. */
    swivels,
  });
}

/** Degrees a composed rotation can leave on a locked elbow axis by rounding alone. */
const ROUNDING = 1e-9;

/** Degrees of swivel that clear a joint of the tolerance at the end of its arc. */
const CLEARANCE = 1;

interface IFit {
  readonly pose: IAutoMoviePose;
  readonly bones: Bones;
  readonly observation: Reader.ILimb;
  /** The fit at the goal's bend as a key of `swivels`, or null where the chord vanishes. */
  readonly key: Fit.IArmSwivelKey | null;
}

function decoder(item: IAutoMovieBone, human: boolean) {
  const { bone, rest } = item;
  const axes = item.axes ??
    AutoMovieGeometryHumanoidJointAxes[bone] ??
    AutoMovieGeometryDefaultJointAxes;
  const basis = AutoMovieHumanoidRestFrame[bone];
  const constraint = item.constraint ??
    (human ? AutoMovieHumanDefaultHumanoidRom[bone] : undefined) ??
    null;
  const angles = Joint.prepareDecomposeJointRotation(axes, basis, {
    bone,
    constraint,
  });
  const scan = constraint && Rom.prepareScanJointRom(bone, constraint);
  const undo = Q.inverse(rest.rotation);
  function admit(
    joint: IAutoMovieJointPose,
    limits: Reader.ILimit[],
    rotation?: Rotation,
  ) {
    scan?.(
      joint,
      (axis, actual, excess) =>
        limits.push({
          joint: bone,
          axis,
          requestedDegrees: actual,
          appliedDegrees: actual,
          actualDegrees: actual,
          excessDegrees: excess,
        }),
      rotation,
    );
    return joint;
  }
  return {
    axes,
    constraint,
    undo,
    admit,
    axis: V.scale(axes.flexion, basis?.flexion?.sign ?? 1),
    hinge: !!constraint?.flexion && !constraint.abduction,
    decode(
      parent: Rotation,
      world: Rotation,
      limits: Reader.ILimit[],
    ): IAutoMovieJointPose {
      const rotation = Q.multiply(undo, Q.multiply(Q.inverse(parent), world));
      return admit({ bone, ...angles(rotation) }, limits, rotation);
    },
  };
}

function sameTurn(a: Rotation, b: Rotation): boolean {
  return (a.w === b.w && V.equals(a, b)) ||
    (a.w === -b.w && a.x === -b.x && a.y === -b.y && a.z === -b.z);
}

/** The least swivel that keeps every joint in range, or none where no swivel does. */
function nearestSwivel(arcs: Fit.ArmSwivelArcs): number {
  const common = Fit.intersectArmSwivelArcs([arcs]);
  if (common.type !== "feasible" && common.type !== "undecided") return 0;
  // An end is where the excess equals its tolerance, so step inside it to where
  // the joint is within its own range.
  return common.arcs.map(({ from, to, middle, nearest }): number => {
    const inside: number = Math.min(CLEARANCE, (to - from) / 2);
    const low: number = MathOps.shortestDegrees(from + inside), high: number = MathOps.shortestDegrees(to - inside);
    return nearest === 0 ? 0 : inside === (to - from) / 2 ? MathOps.shortestDegrees(middle) : Math.abs(low) <= Math.abs(high) ? low : high;
  }).reduce((x, y) => Math.abs(y) < Math.abs(x) ? y : x);
}
