import { AutoMovieEngineKinematics, AutoMovieEngineVector3, AutoMovieEngineMath } from "@automovie/engine";
import type { AutoMovieHumanSide, AutoMovieHumanoidBone, IAutoMovieJointPose, IAutoMovieMotionHumanBody, IAutoMovieMotionHumanJacobian, IAutoMovieMotionHumanPosture, IAutoMovieResolveCenterOfMass, IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";

import { HumanPhysics } from "../../law/internal/HumanPhysics";
import { HumanFoot } from "../../posture/internal/HumanFoot";
import { HumanJacobian } from "../../posture/internal/HumanJacobian";
import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { humanFootBones } from "../../posture/internal/humanFootBones";
import { readHumanFoot } from "../../posture/internal/readHumanFoot";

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
  if (!body.bones.has("spine"))
    HumanPhysics.unsupported(
      "trunk",
      "the body has no lumbar joint for the requested trunk correction",
    );
  const model: IAutoMovieResolveCenterOfMass.IModel = body.massModel;
  const names: ReadonlySet<AutoMovieHumanoidBone> = new Set([
    "spine",
    ...humanFootBones(body),
    ...(support?.bones ?? []),
    ...model.segments.map(
      (
        segment: IAutoMovieResolveCenterOfMass.ISegment,
      ): AutoMovieHumanoidBone => segment.bone,
    ),
  ]);
  const readPose: ReturnType<typeof poseBones.prepare> = poseBones.prepare(
    body,
    names,
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    weight: number,
    resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
    projection?: Parameters<typeof resolveHumanPosture.seeded>[6],
    sides?: readonly AutoMovieHumanSide[],
    share: number = 0,
  ): IAutoMovieMotionHumanPosture => {
    if (weight <= 0) return posture;
    const read: ReturnType<typeof prepareHumanPoseResolution> =
      prepareHumanPoseResolution(resolution);
    const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = readPose(
      resolveHumanPosture.seeded(
        body,
        posture,
        undefined,
        undefined,
        read,
        names,
        projection,
      ).pose,
      read(),
    );
    const hull: IAutoMovieVector3[] = AutoMovieEngineMath.convexHull2D(
      support === undefined
        ? readHumanFoot(body, bones).base(sides)
        : support.points(bones, share),
    );
    if (hull.length < 3) return posture;
    const pivot: IAutoMovieVector3 = bones.get("spine")!.worldPosition;
    const joint: ReturnType<typeof HumanJacobian.read> = HumanJacobian.read(
      body,
      posture,
      bones,
      [FLEXION],
      body.projection.joints,
    );
    const motion: IAutoMovieMotionHumanJacobian.IMotion = joint.motions[0]!;
    const spun: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const centre: IAutoMovieVector3 = AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassMean(
      model,
      (segment: IAutoMovieResolveCenterOfMass.ISegment): IAutoMovieVector3 => {
        const point: IAutoMovieVector3 = AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPoint(
          segment,
          bones.get(segment.bone)!,
        );
        if (motion.moves?.has(segment.bone) === true) {
          const portion: number = segment.mass / model.mass;
          spun.x += portion * (point.x - pivot.x);
          spun.y += portion * (point.y - pivot.y);
          spun.z += portion * (point.z - pivot.z);
        }
        return point;
      },
    );
    if (AutoMovieEngineMath.pointInHull(centre, hull)) return posture;
    const angular: number = AutoMovieEngineVector3.length(motion.angular);
    if (angular === 0) return posture;
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.scale(motion.angular, 1 / angular);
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
    const clamped: IAutoMovieJointPose = joint.clamped.get("spine")!;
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
        AutoMovieEngineVector3.addScaled(arc.fixed, arc.radial, Math.cos(radians)),
        arc.tangent,
        Math.sin(radians),
      );
      if (AutoMovieEngineMath.pointInHull(place, hull)) nearest = degrees;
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
   * at an action share.
   */
  export interface ISupport {
    bones: ReadonlySet<AutoMovieHumanoidBone>;
    points(
      frames: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
      share: number,
    ): IAutoMovieVector3[];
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
    const c: number = AutoMovieEngineVector3.dot(AutoMovieEngineVector3.subtract(point, arc.fixed), inward);
    const radius: number = Math.hypot(a, b);
    if (radius === 0 || Math.abs(c) > radius) continue;
    const phase: number = Math.atan2(b, a);
    const angle: number = Math.acos(c / radius);
    for (const solution of [phase - angle, phase + angle])
      yield (AutoMovieEngineMath.wrapDegrees((solution * 180) / Math.PI) * Math.PI) / 180;
  }
}

/*
 * A stance can borrow the caller's synchronous FK and ROM metadata.
 */
type Balance = (
  posture: IAutoMovieMotionHumanPosture,
  weight: number,
  resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
  projection?: Parameters<typeof resolveHumanPosture.seeded>[6],
  sides?: readonly AutoMovieHumanSide[],
  share?: number,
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
