import {
  AutoMovieCoreAnkleDorsiflexion,
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRomTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { RADIANS } from "../angle-units/RADIANS";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import {
  prepareAssembleHumanPosture,
} from "../body-kinematics/prepareAssembleHumanPosture";
import { prepareFitHumanPosture } from "../body-kinematics/prepareFitHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import { prepareHumanFootPoint } from "../dance-choreography/prepareHumanFootPoint";
import type { IBrace as IBraceOnThighBrace } from "../floor-support/bracing/brace-on-thigh/IBrace";
import type { Read as BraceOnThighRead } from "../floor-support/bracing/brace-on-thigh/Read";
import { preparePalm as braceOnThighPreparePalm } from "../floor-support/bracing/brace-on-thigh/preparePalm";
import { prepareHumanFootSockets } from "../foot-support/prepareHumanFootSockets";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { SIDES } from "../reference-frames/SIDES";
import { prepareHumanFrameLocal } from "../reference-frames/prepareHumanFrameLocal";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import { prepareHipJoints } from "../rider-placement/equestrian/prepareHipJoints";
import { prepareSeatedPairDepth } from "../seated-placement/prepareSeatedPairDepth";
import type { Angles } from "./Angles";
import { BEND_LOWER_ANKLE } from "./BEND_LOWER_ANKLE";
import { BEND_LOWER_HEEL } from "./BEND_LOWER_HEEL";
import { BEND_LOWER_KNEE } from "./BEND_LOWER_KNEE";
import type { IFoot } from "./IFoot";
import type { IPair } from "./IPair";
import type { ITrial } from "./ITrial";
import type { Strategy } from "./Strategy";
import type { Trajectory } from "./Trajectory";
import type { Wrist } from "./Wrist";
import { prepareKneePlanes } from "./prepareKneePlanes";

/**
 * Recover a supported, unilateral squat when the nominal sagittal trajectory folds
 * the lumbar skin into a thigh. Two links locate the hips above the actual
 * ankle centres while both hindfoot goals keep their material pivots. The event
 * solve varies the loaded ankle, knee, pelvis and trunk on their clinical
 * intervals. Playback reads the one resulting contact key.
 */
export function prepareBendSquat(
  context: IAutoMovieMotionHumanActionContext,
  standing: IAutoMovieMotionHumanPosture,
  nominal: IAutoMovieMotionHumanPosture,
  strategy: Strategy,
  side: AutoMovieHumanSide,
  wrist: Wrist,
): Trajectory | undefined {
  const body: IAutoMovieMotionHumanBody = context.body;
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const place: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(body);
  const sockets: Record<
    AutoMovieHumanSide,
    ReturnType<typeof prepareHumanFootSockets>
  > = {
    left: prepareHumanFootSockets(body, "left"),
    right: prepareHumanFootSockets(body, "right"),
  };
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(body);
  const fit: ReturnType<typeof prepareFitHumanPosture> =
    prepareFitHumanPosture(body);
  const hipsAt: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
  function native(p: IAutoMovieMotionHumanPosture): IAutoMovieResolvedBones {
    return posed(resolve(p).pose);
  }
  // Each leg's collisions to refuse.
  const pairs: IPair[] = SIDES.map(
    (s: AutoMovieHumanSide): IPair => ({
      side: s,
      depth: prepareSeatedPairDepth(body, "spine", `${s}UpperLeg`),
      crossed: prepareSeatedPairDepth(
        body,
        `${s}LowerLeg`,
        s === "left" ? "rightUpperLeg" : "leftUpperLeg",
      ),
    }),
  );
  const original = place(native(nominal));
  if (pairs.every((pair) => pair.depth(original) === 0)) return undefined;
  const upright = native(standing);
  // Each foot with its collisions to refuse, the floor it stands on and the
  // places its sockets are asked to keep.
  const feet: IFoot[] = pairs.map((pair: IPair): IFoot => {
    const s: AutoMovieHumanSide = pair.side;
    const g = nominal.limbs[`${s}Leg`]!;
    return {
      ...pair,
      ground: Math.min(...sockets[s](upright).map((f) => f.point.y)),
      targets: sockets[s](upright).map(({ socket }) =>
        prepareHumanFootPoint(
          body,
          s,
          socket,
        )(nominal.joints[`${s}Toes`]?.[0] ?? 0)({
          ankle: g.point,
          rotation: g.rotation!,
        }),
      ),
    };
  });
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  // The other palm presses down on its thigh above the knee.
  const braced: BraceOnThighRead = braceOnThighPreparePalm(
    context,
    other,
    "up",
  );
  const kneePlanes: ReturnType<typeof prepareKneePlanes> =
    prepareKneePlanes(body);
  const palm = humanHandPrepareOffset(body, other, "palm", "flat")();
  const span: number = body.measure.upperArm + body.measure.forearm;
  function clinical(bone: AutoMovieHumanoidBone): IAutoMovieJointConstraint {
    return AutoMovieCoreKinematics.getConstraint(
      bone,
      body.bones[AutoMovieCoreBoneIndex[bone]]?.constraint ?? null,
    )!;
  }
  const spine = clinical("spine"),
    chest = clinical("chest");
  const rollLimit: number = spine.abduction!.max;
  const twistLimit: number = Math.min(spine.twist!.max, chest.twist!.max) * 2;
  const lateralLimit: number =
    Math.min(spine.abduction!.max, chest.abduction!.max) * 2;
  const knee: number = BEND_LOWER_KNEE[strategy];
  const lo: Angles = [knee, 0, 0, -rollLimit, 0, 0, -lateralLimit, -twistLimit];
  const hi: Angles = [
    clinical(`${side}LowerLeg`).flexion!.max,
    AutoMovieCoreAnkleDorsiflexion.loaded,
    clinical(`${side}UpperLeg`).flexion!.max,
    rollLimit,
    spine.flexion!.max,
    chest.flexion!.max,
    lateralLimit,
    twistLimit,
  ];
  const local = prepareHumanFrameLocal({
    origin: standing.root,
    yaw: standing.yaw,
  })(wrist(nominal));
  const lean: number = Math.atan2(-local.x, -local.y) / RADIANS;
  const turn: number =
    (Math.atan2(local.z, Math.abs(local.x)) /
      RADIANS) *
      (side === "left" ? -1 : 1);
  const initial: Angles = [
    knee,
    strategy === "squat" ? hi[1] : BEND_LOWER_ANKLE,
    Math.atan2(body.measure.thigh, body.measure.shank) / RADIANS,
    lean,
    0,
    hi[5],
    lean,
    turn,
  ];
  const ankle = AutoMovieCoreVector3.prepareLerp(
    nominal.limbs.leftLeg!.point,
    nominal.limbs.rightLeg!.point,
  )(0.5);
  function meanStanding(
    a: AutoMovieHumanoidBone,
    b: AutoMovieHumanoidBone,
  ): IAutoMovieVector3 {
    return AutoMovieCoreVector3.prepareLerp(
      upright[AutoMovieCoreBoneIndex[a]]!.worldPosition,
      upright[AutoMovieCoreBoneIndex[b]]!.worldPosition,
    )(0.5);
  }
  const startAnkle = meanStanding("leftFoot", "rightFoot");
  const startKnee = meanStanding("leftLowerLeg", "rightLowerLeg");
  const startHip = meanStanding("leftUpperLeg", "rightUpperLeg");
  const legFrame = { origin: startAnkle, yaw: standing.yaw };
  const lower = prepareHumanFrameLocal(legFrame)(startKnee);
  const upper = prepareHumanFrameLocal({ ...legFrame, origin: startKnee })(
    startHip,
  );
  const startShank: number = Math.atan2(lower.z, lower.y);
  const startThigh: number = Math.atan2(-upper.z, upper.y);
  /**
   * The root and both planted knee planes depend only on the first four
   * coordinates.
   */
  function lowerBody(q: readonly number[]): IAutoMovieMotionHumanPosture {
    const shank: number = (q[1]! + BEND_LOWER_HEEL[strategy]) * RADIANS,
      thigh: number = q[0]! * RADIANS - shank;
    const centre = prepareHumanFramePoint({
      origin: ankle,
      yaw: standing.yaw,
    })({
      x: 0,
      y:
        body.measure.shank * Math.cos(shank) +
        body.measure.thigh * Math.cos(thigh),
      z:
        body.measure.shank * Math.sin(shank) -
        body.measure.thigh * Math.sin(thigh),
    });
    const p: IAutoMovieMotionHumanPosture = {
      ...nominal,
      root: { x: 0, y: 0, z: 0 },
      pitch: q[2]!,
      roll: q[3]!,
    };
    const hips = hipsAt(p.root, humanPostureHeading(p), p.joints.hips);
    return kneePlanes({
      ...p,
      root: AutoMovieCoreVector3.subtract(
        centre,
        AutoMovieCoreVector3.prepareLerp(hips.left, hips.right)(0.5),
      ),
    });
  }
  /**
   * Lay the current trunk angles over the same material lower posture.
   */
  function trunk(
    legs: IAutoMovieMotionHumanPosture,
    q: readonly number[],
  ): IAutoMovieMotionHumanPosture {
    return {
      ...legs,
      joints: {
        ...legs.joints,
        spine: [q[4]!, q[6]! / 2, q[7]! / 2],
        chest: [q[5]!, q[6]! / 2, q[7]! / 2],
      },
    };
  }
  /**
   * Inspect one proposed posture: its legs, trunk and fit, solved afresh.
   */
  function residual(q: readonly number[]): ITrial {
    const legs: IAutoMovieMotionHumanPosture = lowerBody(q);
    const p: IAutoMovieMotionHumanPosture = trunk(legs, q);
    const seeded: IAutoMovieMotionHumanResolveHumanPosture.ISeeded = fit(
      assemble(p),
      undefined,
    );
    const bones: IAutoMovieResolvedBones = posed(seeded.pose);
    const placed = place(bones);
    const site: IBraceOnThighBrace = braced(p, 0);
    const braceWrist = AutoMovieCoreVector3.subtract(
      site.point,
      AutoMovieCoreQuaternion.rotateVector(site.rotation, palm.point),
    );
    const rows: number[] = [
      Math.max(
        0,
        AutoMovieCoreVector3.distance(
          bones[AutoMovieCoreBoneIndex[`${side}UpperArm`]]!.worldPosition,
          wrist(p, bones),
        ) - span,
      ),
      Math.max(
        0,
        AutoMovieCoreVector3.distance(
          bones[AutoMovieCoreBoneIndex[`${other}UpperArm`]]!.worldPosition,
          braceWrist,
        ) - span,
      ),
      ...feet.map((one) => one.depth(placed)),
    ];
    rows.push(...feet.map((one) => one.crossed(placed)));
    for (const { side: s, targets, ground } of feet) {
      const foot = bones[AutoMovieCoreBoneIndex[`${s}Foot`]]!,
        g = p.limbs[`${s}Leg`]!,
        c = g.contact ?? { x: 0, y: 0, z: 0 };
      const read = sockets[s](bones);
      for (let j = 0; j < read.length; ++j) {
        const error = AutoMovieCoreVector3.subtract(
          read[j]!.point,
          targets[j]!,
        );
        rows.push(error.x, error.y, error.z);
      }
      rows.push(
        Math.min(...read.map((f) => f.point.y)) - ground,
        AutoMovieCoreVector3.distance(
          AutoMovieCoreVector3.add(
            g.point,
            AutoMovieCoreQuaternion.rotateVector(g.rotation!, c),
          ),
          AutoMovieCoreVector3.add(
            foot.worldPosition,
            AutoMovieCoreQuaternion.rotateVector(foot.worldRotation, c),
          ),
        ),
      );
    }
    return { rows, legs };
  }
  const q: number[] = initial.map((v, i) =>
    Math.max(lo[i]!, Math.min(hi[i]!, v)),
  );
  let at: ITrial = residual(q);
  function cost(values: readonly number[]): number {
    return values.reduce((sum, v) => sum + v * v, 0);
  }
  const positionalResolution: number =
    body.measure.stature * Math.sin(AutoMovieCoreRomTolerance * RADIANS);
  // Follow the dimension-scaled iteration budget used by SciPy's
  // _minimize_cg. As in Ceres LineSearchMinimizer, reaching a work limit
  // is not convergence. The last improving pose is only a proposal for
  // the caller's support, reach and collision checks.
  const budget = 200 * q.length;
  if (!Number.isFinite(cost(at.rows))) return undefined;
  for (let iteration = 0; iteration < budget; ++iteration) {
    if (Math.max(...at.rows.map(Math.abs)) <= positionalResolution) break;
    const gradients = q.map((_, i) => {
      const moved = q.slice();
      moved[i]! += AutoMovieCoreRomTolerance;
      return residual(moved).rows.reduce(
        (s, v, j) =>
          s + ((v - at.rows[j]!) * at.rows[j]!) / AutoMovieCoreRomTolerance,
        0,
      );
    });
    const largest: number = Math.max(...gradients.map(Math.abs));
    if (largest === 0 || !Number.isFinite(largest)) break;
    const best: number = cost(at.rows);
    let accepted: boolean = false;
    for (
      let step = (hi[0] - lo[0]) / 2;
      step >= AutoMovieCoreRomTolerance;
      step /= 2
    ) {
      const next = q.map((v, i) =>
        Math.max(
          lo[i]!,
          Math.min(hi[i]!, v - (step * gradients[i]!) / largest),
        ),
      );
      if (
        next.every((v, i) => Math.abs(v - q[i]!) < AutoMovieCoreRomTolerance)
      )
        continue;
      const trial: ITrial = residual(next);
      if (!(cost(trial.rows) < best)) continue;
      q.splice(0, q.length, ...next);
      at = trial;
      accepted = true;
      break;
    }
    if (!accepted) break;
  }
  const peak: IAutoMovieMotionHumanPosture = trunk(at.legs, q);
  return (p, ratio, standing) => {
    const joints = { ...p.joints };
    for (const bone of ["spine", "chest"] as const) {
      const old = nominal.joints[bone] ?? [0, 0, 0],
        dest = peak.joints[bone]!,
        now = p.joints[bone] ?? [0, 0, 0];
      joints[bone] = [
        now[0] + ratio * (dest[0] - old[0]),
        now[1] + ratio * (dest[1] - old[1]),
        now[2] + ratio * (dest[2] - old[2]),
      ];
    }
    if (ratio === 0) return p;
    const result: IAutoMovieMotionHumanPosture = {
      ...p,
      pitch: p.pitch + ratio * (peak.pitch - nominal.pitch),
      roll: p.roll + ratio * (peak.roll - nominal.roll),
      joints,
    };
    const currentAnkle = AutoMovieCoreVector3.prepareLerp(
      p.limbs.leftLeg!.point,
      p.limbs.rightLeg!.point,
    )(0.5);
    const standingHips = hipsAt(
      standing.root,
      humanPostureHeading(standing),
      standing.joints.hips,
    );
    const start = AutoMovieCoreVector3.prepareLerp(
      standingHips.left,
      standingHips.right,
    )(0.5);
    const startAnkle = AutoMovieCoreVector3.prepareLerp(
      standing.limbs.leftLeg!.point,
      standing.limbs.rightLeg!.point,
    )(0.5);
    const local = prepareHumanFrameLocal({
      origin: startAnkle,
      yaw: standing.yaw,
    })(start);
    const flex =
      startShank +
      ((q[1]! + BEND_LOWER_HEEL[strategy]) * RADIANS - startShank) * ratio;
    const thigh =
      startThigh +
      ((q[0]! -
        q[1]! -
        BEND_LOWER_HEEL[strategy]) * RADIANS -
        startThigh) * ratio;
    const aim = prepareHumanFramePoint({
      origin: currentAnkle,
      yaw: p.yaw,
    })({
      x: local.x * (1 - ratio),
      y:
        body.measure.shank * Math.cos(flex) +
        body.measure.thigh * Math.cos(thigh) +
        (local.y -
          body.measure.shank * Math.cos(startShank) -
          body.measure.thigh * Math.cos(startThigh)) *
          (1 - ratio),
      z:
        body.measure.shank * Math.sin(flex) -
        body.measure.thigh * Math.sin(thigh) +
        (local.z -
          body.measure.shank * Math.sin(startShank) +
          body.measure.thigh * Math.sin(startThigh)) *
          (1 - ratio),
    });
    const hips = hipsAt(
      { x: 0, y: 0, z: 0 },
      humanPostureHeading(result),
      result.joints.hips,
    );
    return kneePlanes({
      ...result,
      root: AutoMovieCoreVector3.subtract(
        aim,
        AutoMovieCoreVector3.prepareLerp(hips.left, hips.right)(0.5),
      ),
    });
  };
}
