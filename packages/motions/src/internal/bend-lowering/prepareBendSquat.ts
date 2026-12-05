import {
  AutoMovieEngineAnkleDorsiflexion,
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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

import { BEND_LOWER_ANKLE } from "./BEND_LOWER_ANKLE";
import { BEND_LOWER_HEEL } from "./BEND_LOWER_HEEL";
import { BEND_LOWER_KNEE } from "./BEND_LOWER_KNEE";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import {
  prepareAssembleHumanPosture,
} from "../body-kinematics/prepareAssembleHumanPosture";
import { prepareFitHumanPosture } from "../body-kinematics/prepareFitHumanPosture";
import { prepareHipJoints } from "../rider-placement/equestrian/prepareHipJoints";
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import { prepareHumanFootPoint } from "../dance-choreography/prepareHumanFootPoint";
import { prepareHumanFootSockets } from "../foot-support/prepareHumanFootSockets";
import { prepareHumanFrameLocal } from "../reference-frames/prepareHumanFrameLocal";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareSeatedPairDepth } from "../seated-placement/prepareSeatedPairDepth";
import type { Read as BraceOnThighRead } from "../floor-support/bracing/brace-on-thigh/Read";
import { preparePalm as braceOnThighPreparePalm } from "../floor-support/bracing/brace-on-thigh/preparePalm";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import type { IBrace as IBraceOnThighBrace } from "../floor-support/bracing/brace-on-thigh/IBrace";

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
    return AutoMovieEngineKinematics.getConstraint(
      bone,
      body.bones[AutoMovieEngineBoneIndex[bone]]?.constraint ?? null,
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
    AutoMovieEngineAnkleDorsiflexion.loaded,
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
  const lean: number = Math.atan2(-local.x, -local.y) / RAD;
  const turn: number =
    (Math.atan2(local.z, Math.abs(local.x)) / RAD) * (side === "left" ? -1 : 1);
  const initial: Angles = [
    knee,
    strategy === "squat" ? hi[1] : BEND_LOWER_ANKLE,
    Math.atan2(body.measure.thigh, body.measure.shank) / RAD,
    lean,
    0,
    hi[5],
    lean,
    turn,
  ];
  const ankle = AutoMovieEngineVector3.prepareLerp(
    nominal.limbs.leftLeg!.point,
    nominal.limbs.rightLeg!.point,
  )(0.5);
  function meanStanding(
    a: AutoMovieHumanoidBone,
    b: AutoMovieHumanoidBone,
  ): IAutoMovieVector3 {
    return AutoMovieEngineVector3.prepareLerp(
      upright[AutoMovieEngineBoneIndex[a]]!.worldPosition,
      upright[AutoMovieEngineBoneIndex[b]]!.worldPosition,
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
    const shank: number = (q[1]! + BEND_LOWER_HEEL[strategy]) * RAD,
      thigh: number = q[0]! * RAD - shank;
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
      root: AutoMovieEngineVector3.subtract(
        centre,
        AutoMovieEngineVector3.prepareLerp(hips.left, hips.right)(0.5),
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
    const braceWrist = AutoMovieEngineVector3.subtract(
      site.point,
      AutoMovieEngineQuaternion.rotateVector(site.rotation, palm.point),
    );
    const rows: number[] = [
      Math.max(
        0,
        AutoMovieEngineVector3.distance(
          bones[AutoMovieEngineBoneIndex[`${side}UpperArm`]]!.worldPosition,
          wrist(p, bones),
        ) - span,
      ),
      Math.max(
        0,
        AutoMovieEngineVector3.distance(
          bones[AutoMovieEngineBoneIndex[`${other}UpperArm`]]!.worldPosition,
          braceWrist,
        ) - span,
      ),
      ...feet.map((one) => one.depth(placed)),
    ];
    rows.push(...feet.map((one) => one.crossed(placed)));
    for (const { side: s, targets, ground } of feet) {
      const foot = bones[AutoMovieEngineBoneIndex[`${s}Foot`]]!,
        g = p.limbs[`${s}Leg`]!,
        c = g.contact ?? { x: 0, y: 0, z: 0 };
      const read = sockets[s](bones);
      for (let j = 0; j < read.length; ++j) {
        const error = AutoMovieEngineVector3.subtract(
          read[j]!.point,
          targets[j]!,
        );
        rows.push(error.x, error.y, error.z);
      }
      rows.push(
        Math.min(...read.map((f) => f.point.y)) - ground,
        AutoMovieEngineVector3.distance(
          AutoMovieEngineVector3.add(
            g.point,
            AutoMovieEngineQuaternion.rotateVector(g.rotation!, c),
          ),
          AutoMovieEngineVector3.add(
            foot.worldPosition,
            AutoMovieEngineQuaternion.rotateVector(foot.worldRotation, c),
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
    body.measure.stature * Math.sin(AutoMovieEngineRomTolerance * RAD);
  while (Math.max(...at.rows.map(Math.abs)) > positionalResolution) {
    const gradients = q.map((_, i) => {
      const moved = q.slice();
      moved[i]! += AutoMovieEngineRomTolerance;
      return residual(moved).rows.reduce(
        (s, v, j) =>
          s + ((v - at.rows[j]!) * at.rows[j]!) / AutoMovieEngineRomTolerance,
        0,
      );
    });
    const largest: number = Math.max(...gradients.map(Math.abs));
    if (largest === 0) break;
    const best: number = cost(at.rows);
    let accepted: boolean = false;
    for (
      let step = (hi[0] - lo[0]) / 2;
      step >= AutoMovieEngineRomTolerance;
      step /= 2
    ) {
      const next = q.map((v, i) =>
        Math.max(
          lo[i]!,
          Math.min(hi[i]!, v - (step * gradients[i]!) / largest),
        ),
      );
      if (
        next.every((v, i) => Math.abs(v - q[i]!) < AutoMovieEngineRomTolerance)
      )
        continue;
      const trial: ITrial = residual(next);
      if (cost(trial.rows) >= best) continue;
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
    const currentAnkle = AutoMovieEngineVector3.prepareLerp(
      p.limbs.leftLeg!.point,
      p.limbs.rightLeg!.point,
    )(0.5);
    const standingHips = hipsAt(
      standing.root,
      humanPostureHeading(standing),
      standing.joints.hips,
    );
    const start = AutoMovieEngineVector3.prepareLerp(
      standingHips.left,
      standingHips.right,
    )(0.5);
    const startAnkle = AutoMovieEngineVector3.prepareLerp(
      standing.limbs.leftLeg!.point,
      standing.limbs.rightLeg!.point,
    )(0.5);
    const local = prepareHumanFrameLocal({
      origin: startAnkle,
      yaw: standing.yaw,
    })(start);
    const flex =
      startShank +
      ((q[1]! + BEND_LOWER_HEEL[strategy]) * RAD - startShank) * ratio;
    const thigh =
      startThigh +
      ((q[0]! - q[1]! - BEND_LOWER_HEEL[strategy]) * RAD - startThigh) * ratio;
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
      root: AutoMovieEngineVector3.subtract(
        aim,
        AutoMovieEngineVector3.prepareLerp(hips.left, hips.right)(0.5),
      ),
    });
  };
}
type Strategy = Exclude<keyof typeof BEND_LOWER_KNEE, "stoop">;
/**
 * The wrist's place in a posture: fixed, or on a carried surface. A trial
 * offers its same-pose displayed bones.
 */
type Wrist = (
  posture: IAutoMovieMotionHumanPosture,
  bones?: IAutoMovieResolvedBones,
) => IAutoMovieVector3;
type Trajectory = (
  posture: IAutoMovieMotionHumanPosture,
  ratio: number,
  standing: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture;

type Angles = [
  knee: number,
  ankle: number,
  pitch: number,
  roll: number,
  spine: number,
  chest: number,
  lateral: number,
  twist: number,
];

/**
 * A trial's residuals and the lower posture they were read on.
 */
interface ITrial {
  /**
   * The residual rows.
   */
  rows: number[];

  /**
   * The lower posture.
   */
  legs: IAutoMovieMotionHumanPosture;
}
/**
 * A foot's collisions to refuse: the trunk against its thigh, and its shin
 * against the other thigh.
 */
interface IPair {
  side: AutoMovieHumanSide;
  depth: ReturnType<typeof prepareSeatedPairDepth>;
  crossed: ReturnType<typeof prepareSeatedPairDepth>;
}

/**
 * A foot with its collisions, the floor its sockets stand on and the places
 * they are asked to keep.
 */
interface IFoot extends IPair {
  ground: number;
  targets: IAutoMovieVector3[];
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

const RAD: number = Math.PI / 180;

/**
 * Intersect each two-link knee circle with its foot's sagittal plane.
 */
function prepareKneePlanes(
  body: IAutoMovieMotionHumanBody,
): (original: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
  const leg: number = body.measure.shank,
    thigh: number = body.measure.thigh;
  const hipsAt: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
  return (
    original: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => {
    const hips = hipsAt(
      original.root,
      humanPostureHeading(original),
      original.joints.hips,
    );
    const limbs = { ...original.limbs };
    for (const side of SIDES) {
      const goal = limbs[`${side}Leg`]!;
      const frame = { origin: goal.point, yaw: original.yaw };
      const hip = prepareHumanFrameLocal(frame)(hips[side]),
        length = Math.hypot(hip.y, hip.z);
      if (length === 0) continue;
      const along =
        (leg * leg - thigh * thigh + hip.x * hip.x + length * length) /
        (2 * length);
      const across = Math.sqrt(Math.max(0, leg * leg - along * along));
      const knee = prepareHumanFramePoint(frame)({
        x: 0,
        y: (along * hip.y - across * hip.z) / length,
        z: (along * hip.z + across * hip.y) / length,
      });
      limbs[`${side}Leg`] = { ...goal, bend: knee };
    }
    return { ...original, limbs };
  };
}
