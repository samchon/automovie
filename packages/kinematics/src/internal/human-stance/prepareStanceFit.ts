import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryPhysics as Geometry,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTwoBoneReachOperations as Triangle,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieResolvedBones as Bones,
  IAutoMovieFitDigitDescent as Descent,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieMotionHumanFitGoals as Goals,
  IAutoMovieJointPose as Joint,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import type { AutoMoviePhysicsBalance as Balance } from "@automovie/physics";

import type { ISupportInput } from "../human-support/ISupportInput";
import { prepareSupportBalanceModel } from "../human-support/prepareSupportBalanceModel";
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
const lever: number =
  precision / (2 * Math.sin((Film.FILM_REFINEMENT_ANGLE * Q.DEG2RAD) / 2));

// Geometry's projected task descent implements Ceres 70d6efc7c7
// (levenberg_marquardt_strategy.cc:158-171, trust_region_minimizer.cc:801-826,
// solver.h:264) with Pinocchio b4a22836a5 analytic frame & CoM Jacobians and
// Physics' unified certified support-margin service. Convergence alone never
// admits a key.
export function prepareStanceFit(
  input: ISupportInput,
  model: ReturnType<typeof prepareStanceJoints>,
  floor: number,
) {
  const { rig, root } = input;
  const balance = prepareSupportBalanceModel(rig);
  const crossing = input.crossing && prepareCrossingClearance(input);
  // Measured shortest distal limb segment (forearm/shin) in metres. Its
  // squared per-degree displacement `(span * DEG2RAD)^2` sets the physical
  // Marquardt diagonal floor for zero-curvature nullspace joints during
  // Phase 1, preventing 180-deg branch flips without over-damping active limbs.
  const distalSegments: readonly (readonly [Bone, Bone])[] = [
    ["leftLowerArm", "leftHand"],
    ["rightLowerArm", "rightHand"],
    ["leftLowerLeg", "leftFoot"],
    ["rightLowerLeg", "rightFoot"],
  ];
  let distalSpan: number = 0;
  for (const [proximalName, distalName] of distalSegments) {
    const proximalBone = input.bones[Index[proximalName]];
    const distalBone = input.bones[Index[distalName]];
    if (!proximalBone || !distalBone) continue;
    const span: number = V.distance(
      proximalBone.worldPosition,
      distalBone.worldPosition,
    );
    if (span > 0 && (distalSpan === 0 || span < distalSpan)) distalSpan = span;
  }
  const distalDiagonalFloor: number =
    ((distalSpan > 0 ? distalSpan : lever) * Q.DEG2RAD) ** 2;
  // A centreline alone discards the lateral extent of a loaded sole
  // or palm. Keep only supporting vertices on the measured contact plane.
  const patches = new Map<string, readonly Vector[]>();
  function supportPatch(name: string): readonly Vector[] {
    const saved = patches.get(name);
    if (saved) return saved;
    const socket = rig.sites.get(name)!;
    const local = Rigid.prepareLocalPoint(socket.frame);
    const shapes = (rig.geometry ?? rig.segments ?? rig.profile)?.segments.find(
      (s) => s.bone === socket.bone,
    )?.shapes;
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
    return task.shin
      ? task.shin.read(bones)
      : rigSite(rig, bones, task.bearing.site)!;
  }

  const count: number = model.middle.length;
  const descend = K.prepareDescendDigitTasks(count, model.project);
  // A planted point and its normal still permit a turn around the normal.
  // A seat transfer can also release heading while a planted foot pivots.
  const pivot = K.prepareDescendDigitTasks(count + 1, model.project);

  // Build Pinocchio-style analytic articulated Jacobian readers once for both
  // fixed-heading (`count` vars) and free-heading (`count + 1` vars) modes.
  const baseVariables: K.IArticulatedJacobianVariable[] = [
    { type: "rootRotation", axis: { x: 1, y: 0, z: 0 }, frame: "facing" },
    { type: "rootRotation", axis: { x: 0, y: 0, z: 1 }, frame: "root" },
  ];
  for (const link of model.links) {
    for (const axis of link.active) {
      baseVariables.push({ type: "joint", bone: link.bone, axis });
    }
  }
  const fixedJacobian = rig.skeleton
    ? K.prepareArticulatedJacobian({
        skeleton: rig.skeleton,
        jointAxes: AutoMovieGeometryHumanoidJointAxes,
        restFrames: AutoMovieHumanoidRestFrame,
        variables: baseVariables,
      })
    : undefined;
  const pivotJacobian = rig.skeleton
    ? K.prepareArticulatedJacobian({
        skeleton: rig.skeleton,
        jointAxes: AutoMovieGeometryHumanoidJointAxes,
        restFrames: AutoMovieHumanoidRestFrame,
        variables: [
          ...baseVariables,
          { type: "rootRotation", axis: { x: 0, y: 1, z: 0 }, frame: "facing" },
        ],
      })
    : undefined;

  const soles = model.links.flatMap(({ bone }) => {
    if (bone !== "leftFoot" && bone !== "rightFoot") return [];
    const side = bone === "leftFoot" ? "Left" : "Right";
    return ["heel", "ball", "toe"]
      .map((p) => p + side)
      .filter((name) => rig.sites.has(name));
  });

  return function fit(
    tasks: readonly IStanceTask[],
    heading: number,
    preferred: readonly number[],
    prior: readonly number[],
    entered: boolean,
    equilibrium: boolean = true,
    pelvis?: Vector,
    freeHeading = false,
    angles?: readonly Goals.IAngle[],
    atKey = equilibrium,
    interpolated?: Vector,
  ) {
    const pin =
      tasks.find((t) => t.target && !t.moving && !t.bearing.limb) ??
      tasks.find((t) => t.target && !t.moving);
    const first = (pin ?? tasks[0])!;
    const clearance = crossing?.();
    const transfer = tasks.some((t) => t.tangent);
    const guide = tasks.some((t) => t.tangent && t.tangent !== "relative");
    const bracing = equilibrium && tasks.some((t) => t.tangent === "relative");
    const feet = guide
      ? tasks.flatMap((t) =>
          t.target && !t.moving && t.bearing.part.endsWith("Foot")
            ? [t.target.position]
            : [],
        )
      : [];
    const turn = Q.multiply(root.rotation, yaw(heading));
    const free = soles.filter(
      (name) =>
        !tasks.some(
          (task) =>
            !task.moving &&
            !task.relative &&
            task.bearing.part ===
              (name.endsWith("Left") ? "leftFoot" : "rightFoot"),
        ),
    );
    const hasNonAnalytic =
      !!angles?.length || tasks.some((task) => !!task.shin);

    function read(
      x: readonly number[],
      predicted?: Vector,
      withSecondary: boolean = true,
    ): IReading {
      const joints = model.unpack(x);
      const bones = entered ? input.bones : model.resolve(joints);
      const facing = x[count] ? Q.multiply(turn, yaw(x[count]!)) : turn;
      const rotation = Q.multiply(
        Q.multiply(facing, pitch(x[0]!)),
        roll(x[1]!),
      );
      const local = site(first, bones);
      const offset = Q.rotateVector(rotation, local.position);
      const position =
        predicted ??
        (entered
          ? root.position
          : pin
            ? V.subtract(pin.target!.position, offset)
            : { ...root.position, y: floor - offset.y });
      const frame: Frame = { position, rotation };
      const world = Rigid.prepareCompose(frame);
      const points: Vector[] = [];
      const primary: number[] = [];
      const inequalities: number[] = [];
      let miss: number = 0;
      let where: string = "";

      // Track analytic row metadata in one pass so `jacobian()` is O(rows * n)
      // with zero finite-difference FK calls on all standard stance solves.
      type RowSpec =
        | {
            readonly kind: "point";
            readonly bone: Bone;
            readonly point: Vector;
            readonly targetBone?: Bone;
            readonly targetPoint?: Vector;
            readonly onlyY?: boolean;
          }
        | {
            readonly kind: "dir";
            readonly bone: Bone;
            readonly dir: Vector;
            readonly targetBone?: Bone;
            readonly targetDir?: Vector;
            readonly addTarget?: boolean;
            readonly scale: number;
          }
        | {
            readonly kind: "scalarPoint";
            readonly bone: Bone;
            readonly point: Vector;
            readonly normal: Vector;
            readonly active: boolean;
            readonly subtractPin: boolean;
          }
        | {
            readonly kind: "pelvisXZ";
            readonly point: Vector;
          }
        | {
            readonly kind: "coord";
            readonly index: number;
            readonly scale: number;
          }
        | {
            readonly kind: "comNormal";
            readonly normal: Vector;
          }
        | {
            readonly kind: "zero";
          };
      const primarySpecs: RowSpec[] = [];
      const ineqSpecs: RowSpec[] = [];

      // The included angle is invariant under the common root transform.
      // Use the same angular error budget as the supporting normals.
      for (const angle of angles ?? []) {
        const landmark = (pts: Goals.Landmark) => {
          let sum: Vector = { x: 0, y: 0, z: 0 };
          for (const { bone, point } of pts) {
            const link = bones[Index[bone]]!;
            sum = V.add(
              sum,
              point
                ? Rigid.preparePoint(Rigid.bone(link))(point)
                : link.worldPosition,
            );
          }
          return V.scale(sum, 1 / pts.length);
        };
        const [a, b, c] = angle.points;
        const origin = landmark(b);
        const firstRay = V.subtract(landmark(a), origin);
        const secondRay = V.subtract(landmark(c), origin);
        const area = V.length(V.cross(firstRay, secondRay));
        const measured = Math.atan2(area, V.dot(firstRay, secondRay));
        const target = angle.degrees;
        const min =
          (target.type === "exact" ? target.value : target.minimum) * Q.DEG2RAD;
        const max =
          (target.type === "exact" ? target.value : target.maximum) * Q.DEG2RAD;
        const delta = measured - Math.max(min, Math.min(max, measured));
        const displacement = 2 * lever * Math.sin(delta / 2);
        primary.push(displacement);
        if (area <= 0) {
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
          ? world(
              Rigid.prepareCompose(Rigid.bone(bones[Index[relative.bone]]!))(
                relative.frame,
              ),
            )
          : task.target;
        const actual = world(task === first ? local : site(task, bones));
        const actualBone: Bone = shin
          ? shin.bone
          : rig.sites.get(bearing.site)!.bone;
        const goal = target?.position ?? { ...actual.position, y: floor };
        const delta = V.subtract(actual.position, goal);
        primary.push(delta.x, delta.y, delta.z);
        primarySpecs.push({
          kind: "point",
          bone: actualBone,
          point: actual.position,
          targetBone: relative?.bone,
          targetPoint: relative ? goal : undefined,
          onlyY: !target,
        });
        let error = V.length(delta);
        if (!moving || task.tangent) {
          // Grip Z wraps along the cylinder's X axis (transverseWrap).
          // A round handle fixes this line and leaves axial roll free.
          const normal = Q.rotateVector(
            actual.rotation,
            bearing.round ? { x: 0, y: 0, z: 1 } : up,
          );
          const face = target
            ? Q.rotateVector(
                target.rotation,
                bearing.round ? { x: 1, y: 0, z: 0 } : up,
              )
            : up;
          const aligned = bearing.round
            ? V.dot(normal, face) >= 0
            : bearing.grip;
          const angle = V.scale(
            aligned ? V.subtract(normal, face) : V.add(normal, face),
            lever,
          );
          primary.push(angle.x, angle.y, angle.z);
          primarySpecs.push({
            kind: "dir",
            bone: actualBone,
            dir: normal,
            targetBone: relative?.bone,
            targetDir: relative ? face : undefined,
            addTarget: !aligned,
            scale: lever,
          });
          error = Math.max(error, V.length(angle));
          if (task.tangent) {
            const forward = { x: 0, y: 0, z: 1 };
            const actualForward = Q.rotateVector(actual.rotation, forward);
            const tangent =
              task.tangent === "relative"
                ? Q.rotateVector(target!.rotation, forward)
                : task.tangent;
            const drift = V.scale(V.subtract(actualForward, tangent), lever);
            primary.push(drift.x, drift.y, drift.z);
            primarySpecs.push({
              kind: "dir",
              bone: actualBone,
              dir: actualForward,
              targetBone: task.tangent === "relative"
                ? relative?.bone
                : undefined,
              targetDir: task.tangent === "relative" ? tangent : undefined,
              addTarget: false,
              scale: lever,
            });
            error = Math.max(error, V.length(drift));
          }
          if (!relative && !moving && !bearing.grip) points.push(goal);
          if (
            equilibrium &&
            !relative &&
            !moving &&
            !bracing &&
            !crossing &&
            (bearing.site.startsWith("palm") ||
              (bearing.part.endsWith("Foot") &&
                bearing.support?.kind === "ground"))
          ) {
            for (const p of supportPatch(bearing.site)) {
              const patchOffset = Q.rotateVector(actual.rotation, p);
              if (Math.abs(V.dot(patchOffset, face)) <= precision)
                points.push(V.add(goal, patchOffset));
            }
          }
          if (shin) {
            // Even a small tilt can put a different solid below the
            // retained feature. Check the actual minimum at every fit.
            const gap = shin.lowest(actual) - goal.y;
            primary.push(gap);
            error = Math.max(error, Math.abs(gap));
            const place = Rigid.preparePoint(actual);
            for (const [i, off] of shin.patch.entries()) {
              const p = place(off);
              const fixed = patch?.[i] ?? { ...p, y: goal.y };
              const drift = V.subtract(p, fixed);
              primary.push(drift.x, drift.y, drift.z);
              error = Math.max(error, V.length(drift));
              points.push(fixed);
            }
          }
          if (
            !relative &&
            !moving &&
            (bearing.part === "leftFoot" || bearing.part === "rightFoot")
          ) {
            const side: string =
              bearing.part === "leftFoot" ? "Left" : "Right";
            // The heel and ball share the sole datum. The terminal toe
            // can sit above it. A raised toe supplies no bearing area.
            for (const prefix of ["heel", "ball", "toe"]) {
              const siteName: string = prefix + side;
              const socket = rigSite(rig, bones, siteName);
              if (!socket) continue;
              const p = world(socket).position;
              const gap = V.dot(V.subtract(p, goal), face);
              // A toe-tip bearing permits a raised heel. A sole bearing
              // still requires its heel on the supporting plane.
              const flat = prefix === "heel" && !bearing.site.startsWith("toe");
              const residual = flat ? gap : Math.min(0, gap);
              primary.push(residual);
              primarySpecs.push({
                kind: "scalarPoint",
                bone: rig.sites.get(siteName)!.bone,
                point: p,
                normal: face,
                active: flat || gap < 0,
                subtractPin: true,
              });
              error = Math.max(error, Math.abs(residual));
              if (flat || Math.abs(gap) <= precision) points.push(p);
            }
            if (bearing.site.startsWith("toe")) {
              let half = (rig.measures?.get("footBreadth") ?? 0) / 2;
              if (half <= 0) {
                const toeBone =
                  bearing.part === "leftFoot" ? "leftToes" : "rightToes";
                const segs = (rig.geometry ?? rig.segments ?? rig.profile)
                  ?.segments;
                for (const boneName of [toeBone, bearing.part] as const) {
                  const shapes = segs?.find((s) => s.bone === boneName)?.shapes;
                  for (const shape of shapes ?? []) {
                    const core = Geometry.modelSolidCore(shape);
                    let lateral = core.radius;
                    for (const p of core.points)
                      lateral = Math.max(lateral, Math.abs(p.x) + core.radius);
                    if (lateral > half) half = lateral;
                  }
                }
              }
              if (half > 0) {
                const sideAxis = Q.rotateVector(actual.rotation, {
                  x: 1,
                  y: 0,
                  z: 0,
                });
                const horiz = Math.hypot(sideAxis.x, sideAxis.z);
                if (horiz > 1e-6) {
                  const dx = (sideAxis.x / horiz) * half;
                  const dz = (sideAxis.z / horiz) * half;
                  points.push(
                    { x: goal.x + dx, y: goal.y, z: goal.z + dz },
                    { x: goal.x - dx, y: goal.y, z: goal.z - dz },
                  );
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
        primarySpecs.push({
          kind: "scalarPoint",
          bone: rig.sites.get(name)!.bone,
          point,
          normal: { x: 0, y: -1, z: 0 },
          active: floor - point.y > 0,
          subtractPin: true,
        });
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
        primarySpecs.push({ kind: "pelvisXZ", point: actual });
      }

      // A palm on the front of a thigh can be reached by bending
      // forward. Avoid winding the spine into the free arm.
      if (bracing) {
        for (const { bone, active, from } of model.links) {
          if (bone !== "spine" && bone !== "chest") continue;
          for (const [i, axis] of active.entries()) {
            if (axis !== "flexion") {
              primary.push(
                (x[from + i]! - preferred[from + i]!) * Q.DEG2RAD * lever,
              );
              primarySpecs.push({
                kind: "coord",
                index: from + i,
                scale: Q.DEG2RAD * lever,
              });
            }
          }
        }
      }

      // Crossing clearance enters as active-set inequalities inside the same descent.
      if (clearance) {
        for (const gap of clearance.active.values()) {
          const error = gap(frame, bones);
          inequalities.push(error);
          if (error > miss) {
            miss = error;
            where = "crossing clearance";
          }
        }
      }

      // Unified Physics balance service: one declared tolerance (`precision`)
      // shared by the solver's active-set inequality and the admission gate.
      let outside: number = 0;
      let balanceStatus: Balance.ISupportMarginEvaluation["status"] =
        "supported";
      let secondaryGuide: readonly [number, number] | undefined;
      if (equilibrium) {
        const evaluation = balance?.evaluate(frame, bones, points, precision);
        if (!evaluation || evaluation.status === "missingEvidence") {
          outside = Infinity;
          balanceStatus = "missingEvidence";
          inequalities.push(Infinity);
          ineqSpecs.push({ kind: "zero" });
        } else {
          balanceStatus = evaluation.status;
          outside = evaluation.margin < 0 ? -evaluation.margin : 0;
          if (guide && withSecondary) {
            const contacts = feet.length === 2 ? feet : points;
            let gx = 0;
            let gz = 0;
            for (const p of contacts) {
              gx += p.x;
              gz += p.z;
            }
            secondaryGuide = [
              evaluation.com.center.x - gx / contacts.length,
              evaluation.com.center.z - gz / contacts.length,
            ];
          }
          // Continuous C^0 balance inequality inset by cbrt(EPSILON) * precision
          // (~6 nm) so damped LM + Ceres parameterTolerance (1e-8) strictly clear
          // the unchanged `enclosure[0] >= -precision` admission gate in `valid()`
          // without creating a merit discontinuity or pulling supported boundary poses.
          const balanceBound: number =
            precision * (1 - Math.cbrt(Number.EPSILON));
          const violation: number =
            evaluation.status === "supported"
              ? Math.min(0, -evaluation.margin - balanceBound)
              : Math.max(0, -evaluation.enclosure[0] - balanceBound);
          inequalities.push(violation);
          ineqSpecs.push({
            kind: "comNormal",
            normal: evaluation.outwardNormal,
          });
        }
      }

      const secondary: number[] = withSecondary
        ? [
            ...x.map((value, i) => (value - (preferred[i] ?? 0)) * Q.DEG2RAD * lever),
            ...(secondaryGuide ?? []),
          ]
        : [];

      const canAnalytic: boolean =
        !hasNonAnalytic &&
        !(clearance && clearance.active.size > 0) &&
        !entered &&
        predicted === undefined &&
        (x.length === count ? fixedJacobian !== undefined : pivotJacobian !== undefined);

      const jacobian = canAnalytic
        ? (): number[][] => {
            const nVars: number = x.length;
            const reader = x.length === count ? fixedJacobian! : pivotJacobian!;
            const evalJac = reader.evaluate({
              root: frame,
              facing,
              joints: [...model.fixed, ...joints],
              bones,
              bonesInRootFrame: true,
            });
            const totalRows: number =
              primary.length + inequalities.length + secondary.length;
            const rows: number[][] = new Array<number[]>(totalRows);
            for (let r: number = 0; r < totalRows; ++r)
              rows[r] = new Array<number>(nVars).fill(0);

            // Pin derivative: root.position = pin.target - R * p_local(first)
            // (or y-only when unpinned), so every world point derivative
            // subtracts the pinned site's unpinned Jacobian.
            const firstBone: Bone = first.shin
              ? first.shin.bone
              : rig.sites.get(first.bearing.site)!.bone;
            const firstWorld: Vector = world(local).position;
            const pinRows: number[][] = [
              new Array<number>(nVars).fill(0),
              new Array<number>(nVars).fill(0),
              new Array<number>(nVars).fill(0),
            ];
            evalJac.pointRows(firstBone, firstWorld, pinRows, 0, 1);

            const tmp3: number[][] = [
              new Array<number>(nVars).fill(0),
              new Array<number>(nVars).fill(0),
              new Array<number>(nVars).fill(0),
            ];
            const tmpTarget3: number[][] = [
              new Array<number>(nVars).fill(0),
              new Array<number>(nVars).fill(0),
              new Array<number>(nVars).fill(0),
            ];
            let comRowsBuf: number[][] | undefined;
            function ensureComRows(): number[][] {
              if (!comRowsBuf) {
                comRowsBuf = [
                  new Array<number>(nVars).fill(0),
                  new Array<number>(nVars).fill(0),
                  new Array<number>(nVars).fill(0),
                ];
                if (balance) {
                  evalJac.comRows(balance.jacobianSegments, comRowsBuf, 0);
                  if (pin) {
                    for (let c: number = 0; c < nVars; ++c) {
                      comRowsBuf[0]![c] = comRowsBuf[0]![c]! - pinRows[0]![c]!;
                      comRowsBuf[1]![c] = comRowsBuf[1]![c]! - pinRows[1]![c]!;
                      comRowsBuf[2]![c] = comRowsBuf[2]![c]! - pinRows[2]![c]!;
                    }
                  } else {
                    for (let c: number = 0; c < nVars; ++c)
                      comRowsBuf[1]![c] = comRowsBuf[1]![c]! - pinRows[1]![c]!;
                  }
                }
              }
              return comRowsBuf;
            }

            let rowIdx: number = 0;
            for (const spec of primarySpecs) {
              if (spec.kind === "point") {
                evalJac.pointRows(spec.bone, spec.point, tmp3, 0, 1);
                if (spec.targetBone && spec.targetPoint) {
                  evalJac.pointRows(
                    spec.targetBone,
                    spec.targetPoint,
                    tmpTarget3,
                    0,
                    1,
                  );
                  for (let k: number = 0; k < 3; ++k) {
                    const dst = rows[rowIdx + k]!;
                    const a = tmp3[k]!;
                    const b = tmpTarget3[k]!;
                    for (let c: number = 0; c < nVars; ++c)
                      dst[c] = a[c]! - b[c]!;
                  }
                } else if (spec.onlyY) {
                  // goal = { x: actual.x, y: floor, z: actual.z } => dx = 0, dz = 0.
                  const dstY = rows[rowIdx + 1]!;
                  for (let c: number = 0; c < nVars; ++c)
                    dstY[c] = tmp3[1]![c]! - pinRows[1]![c]!;
                } else {
                  for (let k: number = 0; k < 3; ++k) {
                    const dst = rows[rowIdx + k]!;
                    const a = tmp3[k]!;
                    const subPin = pin || k === 1;
                    const pRow = pinRows[k]!;
                    for (let c: number = 0; c < nVars; ++c)
                      dst[c] = subPin ? a[c]! - pRow[c]! : a[c]!;
                  }
                }
                rowIdx += 3;
              } else if (spec.kind === "dir") {
                evalJac.directionRows(
                  spec.bone,
                  spec.dir,
                  spec.scale,
                  rows,
                  rowIdx,
                );
                if (spec.targetBone && spec.targetDir) {
                  evalJac.directionRows(
                    spec.targetBone,
                    spec.targetDir,
                    spec.scale,
                    tmpTarget3,
                    0,
                  );
                  const sign: number = spec.addTarget ? 1 : -1;
                  for (let k: number = 0; k < 3; ++k) {
                    const dst = rows[rowIdx + k]!;
                    const b = tmpTarget3[k]!;
                    for (let c: number = 0; c < nVars; ++c)
                      dst[c] = dst[c]! + sign * b[c]!;
                  }
                }
                rowIdx += 3;
              } else if (spec.kind === "scalarPoint") {
                if (spec.active) {
                  evalJac.pointRows(spec.bone, spec.point, tmp3, 0, 1);
                  const dst = rows[rowIdx]!;
                  const nx: number = spec.normal.x;
                  const ny: number = spec.normal.y;
                  const nz: number = spec.normal.z;
                  for (let c: number = 0; c < nVars; ++c) {
                    const dx =
                      spec.subtractPin && pin
                        ? tmp3[0]![c]! - pinRows[0]![c]!
                        : tmp3[0]![c]!;
                    const dy = spec.subtractPin
                      ? tmp3[1]![c]! - pinRows[1]![c]!
                      : tmp3[1]![c]!;
                    const dz =
                      spec.subtractPin && pin
                        ? tmp3[2]![c]! - pinRows[2]![c]!
                        : tmp3[2]![c]!;
                    dst[c] = nx * dx + ny * dy + nz * dz;
                  }
                }
                rowIdx += 1;
              } else if (spec.kind === "pelvisXZ") {
                evalJac.pointRows("hips", spec.point, tmp3, 0, 1);
                const dstX = rows[rowIdx]!;
                const dstZ = rows[rowIdx + 1]!;
                for (let c: number = 0; c < nVars; ++c) {
                  dstX[c] = pin ? tmp3[0]![c]! - pinRows[0]![c]! : tmp3[0]![c]!;
                  dstZ[c] = pin ? tmp3[2]![c]! - pinRows[2]![c]! : tmp3[2]![c]!;
                }
                rowIdx += 2;
              } else if (spec.kind === "coord") {
                rows[rowIdx]![spec.index] = spec.scale;
                rowIdx += 1;
              } else {
                rowIdx += 1;
              }
            }

            for (const spec of ineqSpecs) {
              if (spec.kind === "comNormal") {
                const com = ensureComRows();
                const dst = rows[rowIdx]!;
                const nx: number = spec.normal.x;
                const nz: number = spec.normal.z;
                for (let c: number = 0; c < nVars; ++c)
                  dst[c] = nx * com[0]![c]! + nz * com[2]![c]!;
              }
              rowIdx += 1;
            }

            if (withSecondary) {
              const secScale: number = Q.DEG2RAD * lever;
              for (let c: number = 0; c < nVars; ++c) {
                rows[rowIdx + c]![c] = secScale;
              }
              if (secondaryGuide) {
                const com = ensureComRows();
                const dstX = rows[rowIdx + nVars]!;
                const dstZ = rows[rowIdx + nVars + 1]!;
                for (let c: number = 0; c < nVars; ++c) {
                  dstX[c] = com[0]![c]!;
                  dstZ[c] = com[2]![c]!;
                }
              }
            }
            return rows;
          }
        : undefined;

      return {
        primary,
        inequalities,
        secondary,
        jacobian,
        root: frame,
        joints,
        bones,
        outside,
        balanceStatus,
        miss,
        where,
      };
    }

    function valid(r: IReading): boolean {
      if (r.balanceStatus !== "supported" || r.miss > precision) return false;
      // Detects arithmetic overflow in primary residual norm.
      if (Math3.overflowsBinary64(Math.hypot(...r.primary))) return false;
      return model.valid(r.joints);
    }

    // Test the actual spline before pinning its first contact again.
    // A different pin at a handoff otherwise shifts an admissible root
    // on every subdivision, even in the limit of a vanishing interval.
    if (interpolated && !clearance && !pelvis) {
      const predicted = read(preferred, interpolated);
      if (valid(predicted))
        return { ...predicted, x: preferred, heading, accepted: true };
    }

    // A feasible preferred posture has zero secondary cost. In particular
    // a stationary hold needs no Jacobian and no iterative fit.
    let x = entered ? preferred : model.project(preferred);
    let result = read(x);

    // A bent knee and a planted foot share the same chain. Accepting a
    // predictor at the film threshold while solving its neighbours to a
    // quarter of it creates a speed spike on the planted foot.
    const tolerance = transfer ? precision / 4 : precision;
    const refine =
      !equilibrium &&
      transfer &&
      result.miss > tolerance &&
      tasks.some((task) => task.shin);

    // One-radian angular trust-region radius keeps local span midpoints and
    // cautious singularity-recovery retries from overshooting joint stops.
    const localRadius: number = 1 / Q.DEG2RAD;

    function solveOnce(
      startSeeds: readonly (readonly number[])[],
      initialRadius?: number,
    ) {
      for (const [i, seed] of startSeeds.entries()) {
        if (
          startSeeds
            .slice(0, i)
            .some((s) => s.every((value, j) => value === seed[j]))
        )
          continue;
        const swivel =
          freeHeading &&
          (tasks.some((task) => task.bearing.pivot) ||
            (clearance !== undefined && clearance.active.size > 0));
        const solve = swivel ? pivot : descend;
        let cachedX: number[] | undefined;
        let cachedReading: IReading | undefined;
        const matchesCached = (v: readonly number[]): boolean =>
          cachedX !== undefined &&
          cachedX.length === v.length &&
          cachedX.every((val, idx) => val === v[idx]);
        const attempt = solve({
          start: swivel ? [...seed, 0] : seed,
          prepare: (v, _needJacobian, isNewPoint) => {
            if (!isNewPoint && cachedReading !== undefined && matchesCached(v))
              return;
            cachedX = [...v];
            cachedReading = read(v, undefined, atKey);
          },
          read: (v) =>
            cachedReading !== undefined && matchesCached(v)
              ? cachedReading
              : read(v, undefined, atKey),
          secondaryAfterPrimary: true,
          stopAtTolerance: !atKey || transfer,
          tolerance: () => tolerance,
          ...(initialRadius === undefined ? {} : { initialRadius }),
          minDiagonal: distalDiagonalFloor,
          maxIterations: 150,
          skipFinalJacobian: true,
        });
        const candidate =
          cachedReading !== undefined && matchesCached(attempt.values)
            ? cachedReading
            : read(attempt.values);
        const accepted = valid(candidate);
        const candMerit = Math.hypot(
          ...candidate.primary,
          ...(candidate.inequalities ?? []).map((v) => Math.max(0, v)),
        );
        const resMerit = Math.hypot(
          ...result.primary,
          ...(result.inequalities ?? []).map((v) => Math.max(0, v)),
        );
        if (accepted || candMerit < resMerit) {
          result = candidate;
          x = attempt.values;
        }
        if (accepted) break;
      }
    }

    if (!entered && (!valid(result) || refine)) {
      const seeds: (readonly number[])[] = [];
      if (atKey) {
        if (
          tasks.some(
            (t) =>
              t.relative ||
              t.shin?.flexion ||
              t.tangent ||
              (!crossing &&
                Math.abs(preferred[0]!) >= 90 &&
                t.bearing.site.startsWith("palm")),
          )
        )
          seeds.push(x);
        // At full extension a knee has zero derivative along the leg.
        // Solve the sagittal triangle to the lifted socket. Removing
        // its horizontal travel would seed a vertical lift even when
        // the leg has to swing behind the hip.
        for (const task of tasks) {
          if (!task.moving || !task.target) continue;
          const side =
            task.bearing.part === "leftFoot"
              ? "left"
              : task.bearing.part === "rightFoot"
                ? "right"
                : null;
          if (!side) continue;
          const hip = input.bones[Index[`${side}UpperLeg` as const]];
          const knee = input.bones[Index[`${side}LowerLeg` as const]];
          const ankle = input.bones[Index[`${side}Foot` as const]];
          if (!hip || !knee || !ankle) continue;
          const a: number = V.distance(hip.worldPosition, knee.worldPosition);
          const b: number = V.distance(knee.worldPosition, ankle.worldPosition);
          const local = rigSite(rig, input.bones, task.bearing.site)!;
          const shift = V.subtract(
            Rigid.prepareLocalPoint(root)(task.target.position),
            local.position,
          );
          const down: number = a + b - shift.y;
          const length: number = Math.hypot(down, shift.z);
          if (
            a <= 0 ||
            b <= 0 ||
            Math.abs(a - b) >= length ||
            length >= a + b
          )
            continue;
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
      // Try the 1-radian local trust-region radius first so warm-started keys
      // and span midpoints stay on the continuous limb branch; fall back to
      // Ceres default initialRadius (1e4) on infeasible keys so large-basin
      // active-set equilibrium solves (with DAQP soft-slack scaling) converge.
      solveOnce(seeds, localRadius);
      if (atKey && !valid(result)) solveOnce(seeds, undefined);
    }

    // Active-set crossing discovery: if moving into the solved pose activated
    // a new body/obstacle contact pair, include it in inequalities and re-solve.
    if (clearance && valid(result)) {
      for (;;) {
        const violated = clearance.inspect(result.root, result.bones);
        if (violated === undefined)
          return {
            ...result,
            where: "crossing geometry",
            x,
            heading,
            accepted: false,
          };
        if (!violated) break;
        if (entered) return { ...read(x), x, heading, accepted: false };
        const correct = freeHeading ? pivot : descend;
        const startX = freeHeading && x.length === count ? [...x, 0] : x;
        const runClearance = (radius?: number) => {
          let clrX: number[] | undefined;
          let clrReading: IReading | undefined;
          const clrMatches = (v: readonly number[]): boolean =>
            clrX !== undefined &&
            clrX.length === v.length &&
            clrX.every((val, idx) => val === v[idx]);
          const attempt = correct({
            start: startX,
            prepare: (v, _needJacobian, isNewPoint) => {
              if (!isNewPoint && clrReading !== undefined && clrMatches(v))
                return;
              clrX = [...v];
              clrReading = read(v, undefined, false);
            },
            read: (v) =>
              clrReading !== undefined && clrMatches(v)
                ? clrReading
                : read(v, undefined, false),
            stopAtTolerance: true,
            tolerance: () => precision / 2,
            ...(radius === undefined ? {} : { initialRadius: radius }),
            minDiagonal: distalDiagonalFloor,
            maxIterations: 150,
            skipFinalJacobian: true,
          });
          const reading =
            clrReading !== undefined && clrMatches(attempt.values)
              ? clrReading
              : read(attempt.values);
          return { values: attempt.values, reading };
        };
        let solvedClearance = runClearance(localRadius);
        if (atKey && !valid(solvedClearance.reading)) {
          const retry = runClearance(undefined);
          if (
            valid(retry.reading) ||
            retry.reading.miss < solvedClearance.reading.miss
          ) {
            solvedClearance = retry;
          }
        }
        x = solvedClearance.values;
        result = solvedClearance.reading;
        if (!valid(result)) break;
      }
    }

    return {
      ...result,
      x: x.length === count ? x : x.slice(0, count),
      heading: heading + (x[count] ?? 0),
      accepted: valid(result),
    };
  };
}

interface IReading extends Descent.IReading {
  readonly root: Frame;
  readonly joints: Joint[];
  readonly bones: Bones;
  readonly outside: number;
  readonly balanceStatus: Balance.ISupportMarginEvaluation["status"];
  readonly miss: number;
  readonly where: string;
}
