import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuditBalance } from "../../audit/internal/AutoMovieMotionHumanAuditBalance";
import { HumanFoot } from "../../posture/internal/HumanFoot";
import { readHumanFoot } from "../../posture/internal/readHumanFoot";

/*
 * Measures of a held stance on displayed poses, shared by the step 4 capture
 * cases (stretching, dance, sport): how far the body's extrapolated centre of
 * mass stands outside one standing foot, a joint's clinical angle, and the
 * angle between two bones.
 */
export namespace StanceVerdicts {
  /*
   * How far the extrapolated centre of mass lies outside one standing foot's
   * bearing outline, metres: the margin of stability negated, negative inside.
   * The velocity is the central difference over the balance audit's step
   * (`AutoMovieMotionHumanAuditBalance.STEP`), clamped into the film.
   * Parameter performance: The performance.
   * Parameter subject: The performer.
   * Parameter body: Their body.
   * Parameter side: The standing foot.
   * Parameter seconds: Film seconds.
   * Returns: Metres.
   */
  export function outside(
    performance: IAutoMovieMotionHumanPerformance.IView,
    subject: string,
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    seconds: number,
  ): number {
    function centre(t: number): IAutoMovieVector3 {
      return AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPlace(
        body.massModel,
        performance.bones(subject, t),
      );
    }
    const before: number = Math.max(
      0,
      seconds - AutoMovieMotionHumanAuditBalance.STEP,
    );
    const after: number = Math.min(
      performance.duration,
      seconds + AutoMovieMotionHumanAuditBalance.STEP,
    );
    const a: IAutoMovieVector3 = centre(before);
    const b: IAutoMovieVector3 = centre(after);
    const span: number = after - before;
    const velocity: IAutoMovieVector3 =
      span > 0
        ? {
            x: (b.x - a.x) / span,
            y: (b.y - a.y) / span,
            z: (b.z - a.z) / span,
          }
        : { x: 0, y: 0, z: 0 };
    return -AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassMargin(
      AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassExtrapolate(
        centre(seconds),
        velocity,
        AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPendulum(
          body.measure.hipHeight,
        ),
      ),
      readHumanFoot(body, performance.bones(subject, seconds)).base([side]),
    );
  }
  /*
   * The worst of `outside` over a window on the 24 Hz grid.
   * Parameter performance: The performance.
   * Parameter subject: The performer.
   * Parameter body: Their body.
   * Parameter side: The standing foot.
   * Parameter from: Film seconds.
   * Parameter to: Film seconds.
   * Returns: Metres and the second.
   */
  export function worstOutside(
    performance: IAutoMovieMotionHumanPerformance.IView,
    subject: string,
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    from: number,
    to: number,
  ): IWorstOutsideResult {
    let worst: IWorstOutsideWorst = { value: -Infinity, at: from };
    for (let t: number = from; t <= to + 1e-9; t += 1 / 24) {
      const v: number = outside(performance, subject, body, side, t);
      if (v > worst.value) worst = { value: v, at: t };
    }
    return worst;
  }

  /*
   * A joint's displayed clinical angles, degrees.
   * Parameter performance: The performance.
   * Parameter subject: The performer.
   * Parameter bone: The joint.
   * Parameter seconds: Film seconds.
   * Returns: Flexion, abduction and twist; zeros when the pose omits the joint.
   */
  export function joint(
    performance: Pick<IAutoMovieMotionHumanPerformance.IView, "pose">,
    subject: string,
    bone: AutoMovieHumanoidBone,
    seconds: number,
  ): [number, number, number] {
    for (const j of performance.pose(subject, seconds)
      .joints as IAutoMovieJointPose[])
      if (j.bone === bone)
        return [j.flexion ?? 0, j.abduction ?? 0, j.twist ?? 0];
    return [0, 0, 0];
  }

  /*
   * The angle at a middle bone between the segments to its parent and child
   * joints, degrees: 180 for a straight limb.
   * Parameter performance: The performance.
   * Parameter subject: The performer.
   * Parameter a: The proximal joint's bone.
   * Parameter b: The middle joint's bone.
   * Parameter c: The distal joint's bone.
   * Parameter seconds: Film seconds.
   * Returns: Degrees.
   */
  export function included(
    performance: Pick<IAutoMovieMotionHumanPerformance.IView, "bones">,
    subject: string,
    a: AutoMovieHumanoidBone,
    b: AutoMovieHumanoidBone,
    c: AutoMovieHumanoidBone,
    seconds: number,
  ): number {
    const bones = performance.bones(subject, seconds);
    const p: IAutoMovieVector3 = bones.get(a)!.worldPosition;
    const q: IAutoMovieVector3 = bones.get(b)!.worldPosition;
    const r: IAutoMovieVector3 = bones.get(c)!.worldPosition;
    const u = { x: p.x - q.x, y: p.y - q.y, z: p.z - q.z };
    const v = { x: r.x - q.x, y: r.y - q.y, z: r.z - q.z };
    const cos: number =
      (u.x * v.x + u.y * v.y + u.z * v.z) /
      (Math.hypot(u.x, u.y, u.z) * Math.hypot(v.x, v.y, v.z));
    return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
  }
}

/*
 * The record of `IWorstOutsideWorst`'s site.
 */
type IWorstOutsideWorst = { value: number; at: number };

/*
 * The record of `IWorstOutsideResult`'s site.
 */
type IWorstOutsideResult = { value: number; at: number };
