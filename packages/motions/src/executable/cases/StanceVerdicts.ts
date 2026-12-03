import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuditBalance } from "../../audit/internal/AutoMovieMotionHumanAuditBalance";
import { prepareReadHumanFoot } from "../../posture/internal/prepareReadHumanFoot";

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
   * Returns: The reader of the distance at a film second, metres.
   */
  export function prepareOutside(
    performance: IAutoMovieMotionHumanPerformance.IView,
    subject: string,
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (t: number) => number {
    const bonesOf: ReturnType<typeof performance.bones> =
      performance.bones(subject);
    const place: ReturnType<
      typeof AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace
    > = AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(
      body.massModel,
    );
    const extrapolate: ReturnType<
      typeof AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassExtrapolate
    > = AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassExtrapolate(
      AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPendulum(
        body.measure.hipHeight,
      ),
    );
    const readFoot: ReturnType<typeof prepareReadHumanFoot> =
      prepareReadHumanFoot(body);
    function centre(t: number): IAutoMovieVector3 {
      return place(bonesOf(t));
    }
    return (t: number): number => {
      const before: number = Math.max(
        0,
        t - AutoMovieMotionHumanAuditBalance.STEP,
      );
      const after: number = Math.min(
        performance.end,
        t + AutoMovieMotionHumanAuditBalance.STEP,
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
      return -AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassMargin(
        readFoot(bonesOf(t)).base([side]),
      )(extrapolate(centre(t), velocity));
    };
  }
  /*
   * The worst of `prepareOutside` over a window on the 24 Hz grid.
   * Parameter performance: The performance.
   * Parameter subject: The performer.
   * Parameter body: Their body.
   * Parameter side: The standing foot.
   * Parameter start: Film seconds.
   * Parameter end: Film seconds.
   * Returns: Metres and the second.
   */
  export function worstOutside(
    performance: IAutoMovieMotionHumanPerformance.IView,
    subject: string,
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    start: number,
    end: number,
  ): IWorstOutsideWorst {
    let worst: IWorstOutsideWorst = { value: -Infinity, time: start };
    const outside: ReturnType<typeof prepareOutside> = prepareOutside(
      performance,
      subject,
      body,
      side,
    );
    for (let t: number = start; t <= end + 1e-9; t += 1 / 24) {
      const v: number = outside(t);
      if (v > worst.value) worst = { value: v, time: t };
    }
    return worst;
  }

  /*
   * A joint's displayed clinical angles, degrees.
   * Parameter performance: The performance.
   * Parameter subject: The performer.
   * Parameter bone: The joint.
   * Parameter t: Film seconds.
   * Returns: Flexion, abduction and twist; zeros when the pose omits the joint.
   */
  export function joint(
    performance: Pick<IAutoMovieMotionHumanPerformance.IView, "pose">,
    subject: string,
    bone: AutoMovieHumanoidBone,
    t: number,
  ): [number, number, number] {
    for (const j of performance.pose(subject)(t)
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
   * Returns: The reader of the angle at a film second, degrees.
   */
  export function prepareIncluded(
    performance: Pick<IAutoMovieMotionHumanPerformance.IView, "bones">,
    subject: string,
    a: AutoMovieHumanoidBone,
    b: AutoMovieHumanoidBone,
    c: AutoMovieHumanoidBone,
  ): (t: number) => number {
    const bonesOf: ReturnType<typeof performance.bones> =
      performance.bones(subject);
    const first: number = AutoMovieEngineBoneIndex[a];
    const middle: number = AutoMovieEngineBoneIndex[b];
    const last: number = AutoMovieEngineBoneIndex[c];
    return (t: number): number => {
      const bones = bonesOf(t);
      const p: IAutoMovieVector3 = bones[first]!.worldPosition;
      const q: IAutoMovieVector3 = bones[middle]!.worldPosition;
      const r: IAutoMovieVector3 = bones[last]!.worldPosition;
      const u = { x: p.x - q.x, y: p.y - q.y, z: p.z - q.z };
      const v = { x: r.x - q.x, y: r.y - q.y, z: r.z - q.z };
      const cos: number =
        (u.x * v.x + u.y * v.y + u.z * v.z) /
        (Math.hypot(u.x, u.y, u.z) * Math.hypot(v.x, v.y, v.z));
      return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
    };
  }
}

/*
 * The record of `IWorstOutsideWorst`'s site.
 */
type IWorstOutsideWorst = { value: number; time: number };
