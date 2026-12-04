import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanPhysics } from "../../law/internal/HumanPhysics";
import type { IHumanPoseBones } from "../../internal/body-kinematics/IHumanPoseBones";
import { humanFootBones } from "../../internal/foot-support/humanFootBones";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareReadHumanFoot } from "../../internal/foot-support/prepareReadHumanFoot";
import { prepareReadHumanJacobian } from "../../internal/arm-trajectory/kinematics/prepareReadHumanJacobian";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";

/*
 * Tilt a supported trunk only enough to put its centre over its actual foot
 * support (Hof, Gazendam and Sinke 2005), by the spine's flexion axis. The body
 * below the spine is fixed. Rodrigues' formula gives the moved mass centre at
 * the intersection of its arc with a support edge.
 * Parameter body: The body whose segment masses, lumbar axis and sole frames are
 * read.
 * Returns: One instantaneous closed-form shift, scaled by the caller's weight.
 */
export function prepareHumanTrunkBalance(
  body: IAutoMovieMotionHumanBody,
  support?: prepareHumanTrunkBalance.ISupport,
): Balance {
  if (body.bones[AutoMovieEngineBoneIndex.spine] === undefined)
    HumanPhysics.unsupported(
      "trunk",
      "the body has no lumbar joint for the requested trunk correction",
    );
  const model: IAutoMovieResolveCenterOfMass.IModel = body.massModel;
  const names: readonly AutoMovieHumanoidBone[] = [
    "spine",
    ...humanFootBones(body),
    ...(support?.bones ?? []),
    ...model.segments.map(
      (
        segment: IAutoMovieResolveCenterOfMass.ISegment,
      ): AutoMovieHumanoidBone => segment.bone,
    ),
  ];
  const readPose: IHumanPoseBones = preparePoseBones(body, names);
  const mean: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassMean
  > = AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassMean(model);
  const indices: readonly number[] = model.segments.map(
    (segment: IAutoMovieResolveCenterOfMass.ISegment): number =>
      AutoMovieEngineBoneIndex[segment.bone],
  );
  const pointsOf: readonly ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPoint
  >[] = model.segments.map((segment: IAutoMovieResolveCenterOfMass.ISegment) =>
    AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPoint(segment),
  );
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, names);
  const readFoot: ReturnType<typeof prepareReadHumanFoot> =
    prepareReadHumanFoot(body);
  const jacobian: ReturnType<typeof prepareReadHumanJacobian> =
    prepareReadHumanJacobian(body, [FLEXION], body.projection.joints);
  // The bones the flexion moves, by bone; none when it moves every bone.
  const moved: Partial<Record<AutoMovieHumanoidBone, true>> = {};
  for (const bone of jacobian.moves[0] ?? []) moved[bone] = true;
  const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    AutoMovieEngineMath.prepareConvexHull2D();
  return (
    posture: IAutoMovieMotionHumanPosture,
    weight: number,
    _projection?: IAutoMovieMotionHumanPosture.Projection | undefined,
    sides?: readonly AutoMovieHumanSide[],
    ratio: number = 0,
  ): IAutoMovieMotionHumanPosture => {
    if (weight <= 0) return posture;
    const bones: IAutoMovieResolvedBones = readPose(resolve(posture).pose);
    const hull: IAutoMovieVector3[] = hullOf(
      support === undefined
        ? readFoot(bones).base(sides)
        : support.points(bones, ratio),
    );
    if (hull.length < 3) return posture;
    const pivot: IAutoMovieVector3 =
      bones[AutoMovieEngineBoneIndex.spine]!.worldPosition;
    const joint: ReturnType<typeof jacobian.read> = jacobian.read(
      posture,
      bones,
    );
    const inHull: ReturnType<typeof AutoMovieEngineMath.preparePointInHull> =
      AutoMovieEngineMath.preparePointInHull(hull);
    const motion: IAutoMovieMotionHumanJacobian.IMotion = joint.motions[0]!;
    const placed: IAutoMovieVector3[] = pointsOf.map(
      (
        place: (typeof pointsOf)[number],
        at: number,
      ): IAutoMovieVector3 => place(bones[indices[at]!]!),
    );
    const centre: IAutoMovieVector3 = mean(
      (_segment: IAutoMovieResolveCenterOfMass.ISegment, at: number) =>
        placed[at]!,
    );
    // The mass-weighted offset from the pivot of the segments the joint moves,
    // summed in segment order.
    let spunX: number = 0;
    let spunY: number = 0;
    let spunZ: number = 0;
    model.segments.forEach(
      (segment: IAutoMovieResolveCenterOfMass.ISegment, at: number): void => {
        if (moved[segment.bone] !== true) return;
        const point: IAutoMovieVector3 = placed[at]!;
        const portion: number = segment.mass / model.mass;
        spunX += portion * (point.x - pivot.x);
        spunY += portion * (point.y - pivot.y);
        spunZ += portion * (point.z - pivot.z);
      },
    );
    const spun: IAutoMovieVector3 = { x: spunX, y: spunY, z: spunZ };
    if (inHull(centre)) return posture;
    const angular: number = AutoMovieEngineVector3.length(motion.angular);
    if (angular === 0) return posture;
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      motion.angular,
      1 / angular,
    );
    const radial: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      spun,
      axis,
      -AutoMovieEngineVector3.dot(spun, axis),
    );
    const arc: IArc = {
      fixed: AutoMovieEngineVector3.subtract(centre, radial),
      radial,
      tangent: AutoMovieEngineVector3.cross(axis, radial),
    };
    const clamped: IAutoMovieJointPose = joint.clamped[0]!;
    const flexion: number = clamped.flexion ?? 0;
    let nearest: number = Infinity;
    for (const radians of crossings(arc, hull)) {
      const degrees: number = radians / angular;
      if (Math.abs(degrees) >= Math.abs(nearest)) continue;
      const trial: IAutoMovieJointPose = body.projection.joints.values(
        "spine",
        flexion + degrees,
        clamped.abduction,
        clamped.twist,
      );
      if (
        trial.flexion !== flexion + degrees ||
        trial.abduction !== clamped.abduction ||
        trial.twist !== clamped.twist
      )
        continue;
      const place: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
        AutoMovieEngineVector3.addScaled(
          arc.fixed,
          arc.radial,
          Math.cos(radians),
        ),
        arc.tangent,
        Math.sin(radians),
      );
      if (inHull(place)) nearest = degrees;
    }
    if (nearest === Infinity) return posture;
    return {
      ...posture,
      joints: {
        ...posture.joints,
        spine: [
          flexion + nearest * weight,
          clamped.abduction ?? 0,
          clamped.twist ?? 0,
        ],
      },
    };
  };
}

/*
 * Additional contacts used by a trunk correction during a mixed-support action.
 */
export namespace prepareHumanTrunkBalance {
  /*
   * The fixed frame demand and the actual support points placed on those frames
   * at an action ratio.
   */
  export interface ISupport {
    bones: readonly AutoMovieHumanoidBone[];
    points(frames: IAutoMovieResolvedBones, ratio: number): IAutoMovieVector3[];
  }
}

/*
 * The clinical turn that tilts the upper body without moving the planted feet.
 */
const FLEXION: IAutoMovieMotionHumanJacobian.IVariable = {
  kind: "angle",
  bone: "spine",
  axis: 0,
};

/*
 * Angles in radians where the moving mass centre meets a hull edge's supporting
 * line.
 */
function* crossings(
  arc: IArc,
  hull: readonly IAutoMovieVector3[],
): Iterable<number> {
  for (const [index, point] of hull.entries()) {
    const edge: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      hull[(index + 1) % hull.length]!,
      point,
    );
    const inward: IAutoMovieVector3 = { x: -edge.z, y: 0, z: edge.x };
    const a: number = AutoMovieEngineVector3.dot(arc.radial, inward);
    const b: number = AutoMovieEngineVector3.dot(arc.tangent, inward);
    const c: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(point, arc.fixed),
      inward,
    );
    const radius: number = Math.hypot(a, b);
    if (radius === 0 || Math.abs(c) > radius) continue;
    const phase: number = Math.atan2(b, a);
    const angle: number = Math.acos(c / radius);
    for (const solution of [phase - angle, phase + angle])
      yield (AutoMovieEngineMath.wrapDegrees((solution * 180) / Math.PI) *
        Math.PI) /
        180;
  }
}

/*
 * A stance can borrow the caller's synchronous FK and ROM metadata.
 */
type Balance = (
  posture: IAutoMovieMotionHumanPosture,
  weight: number,
  projection?: IAutoMovieMotionHumanPosture.Projection | undefined,
  sides?: readonly AutoMovieHumanSide[],
  ratio?: number,
) => IAutoMovieMotionHumanPosture;

/*
 * A tilted mass centre is a fixed point plus cos and sin terms of the lumbar
 * angle.
 */
interface IArc {
  /*
   * The portion of the centre invariant under rotation, world metres.
   */
  fixed: IAutoMovieVector3;
  /*
   * The radial term of the impact of the rotated subtree on the total mass
   * centre.
   */
  radial: IAutoMovieVector3;
  /*
   * The perpendicular term in the direction of a positive clinical turn.
   */
  tangent: IAutoMovieVector3;
}
