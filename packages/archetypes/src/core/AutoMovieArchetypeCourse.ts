import {
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionCourse,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "./AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRefusal } from "./AutoMovieArchetypeRefusal";
import { AutoMovieArchetypeUnits } from "./AutoMovieArchetypeUnits";
import { ArchetypeCourseLegs } from "./internal/ArchetypeCourseLegs";
import { ArchetypeCourseTimed } from "./internal/ArchetypeCourseTimed";

/**
 * The path a moving support follows and how fast it goes along it: straight
 * legs and circular turns with speeds, or a path timed by samples.
 *
 * A course of legs is what an author writes for a vehicle, a cart or a ridden
 * animal. Its curvature is piecewise constant, which is what lets a car's
 * steering angle, a motorcycle's lean and a crank's turn be read from it in
 * closed form, and its speed is the engine's `speedProfile`: without speed
 * marks, a constant acceleration from the start speed up to the cruising speed
 * and a constant braking to the end speed at the end of the last leg, which
 * from rest to rest is a trapezoid and on a course too short to cruise peaks
 * below the cruising speed; with a speed mark at each leg's end, each leg is
 * driven from the speed it starts at to its mark at the course's rates, holding
 * the faster of the two, so a car brakes late into a slow corner and
 * accelerates early out of it, and a leg between two stops runs up to the
 * cruising speed. A leg may climb or fall at a constant grade and may be driven
 * in reverse, and the support may stand at a stop for a pause. A timed course
 * instead passes through points at stated seconds (`timed`). Either form plans
 * into the same `IPlan`, which every ride reads.
 *
 * The engine's `AutoMovieEngineMotionCourse` plans both forms; this namespace
 * keeps the archetype rides' names for its contract and turns the engine's
 * failures into `AutoMovieArchetypeRefusal`s with the same fields. A
 * `transition` eases each join where the curvature would step with a clothoid,
 * so a steering wheel or a lean read from it never jumps.
 *
 * Headings are degrees about `+Y`: 0 faces `+Z` and a positive heading turns
 * toward `+X`, the left of someone facing `+Z`, so a positive turn is a left
 * turn.
 */
export namespace AutoMovieArchetypeCourse {
  /**
   * One leg of an archetype course: a straight or a circular turn. The engine's
   * course also takes clothoid legs (`IAutoMovieMotionCourse.Leg`); the
   * archetype rides read each leg's shape by these two kinds, so they plan
   * clothoids only through `ICourse.transition`.
   */
  export type Leg = IStraight | ITurn;

  /**
   * What every leg may carry beside its shape
   * (`IAutoMovieMotionCourse.ILegBase`).
   */
  export type ILegBase = IAutoMovieMotionCourse.ILegBase;

  /** A straight leg (`IAutoMovieMotionCourse.IStraight`). */
  export type IStraight = IAutoMovieMotionCourse.IStraight;

  /** A circular turn (`IAutoMovieMotionCourse.ITurn`). */
  export type ITurn = IAutoMovieMotionCourse.ITurn;

  /**
   * A course of legs (`IAutoMovieMotionCourse.ICourse`) whose legs are
   * straights and turns; its `transition` eases every join where curvature
   * steps.
   */
  export interface ICourse extends Omit<
    IAutoMovieMotionCourse.ICourse,
    "legs"
  > {
    /** The legs in order, at least one. */
    legs: readonly Leg[];
  }

  /** Where a course starts (`IAutoMovieMotionCourse.ICourseStart`). */
  export type ICourseStart = IAutoMovieMotionCourse.ICourseStart;

  /** One sample of a timed course (`IAutoMovieMotionCourse.ISample`). */
  export type ISample = IAutoMovieMotionCourse.ISample;

  /** A course timed by samples (`IAutoMovieMotionCourse.ITimed`). */
  export type ITimed = IAutoMovieMotionCourse.ITimed;

  /**
   * The state of a support on its course at a second: the fields the archetype
   * rides read of `IAutoMovieMotionCourse.IState`.
   */
  export interface IState {
    /** Distance travelled along the path, metres. */
    distance: number;

    /** Speed along the path, metres per second. */
    speed: number;

    /**
     * Distance travelled forward less distance travelled in reverse, metres:
     * what a road wheel rolls, as `distance` is what the path covers.
     */
    progress: number;

    /**
     * The path's signed curvature seen from above, one over metres: positive
     * where it bends to the left of the way the support travels, zero on a
     * straight leg.
     */
    curvature: number;

    /** Whether the support travels backward, facing against its motion. */
    reverse: boolean;

    /**
     * The root's placement in the world: on the path, facing the way the
     * support faces, pitched with the grade.
     */
    placement: IAutoMovieTransform;
  }

  /** Where a planned path bends (`IAutoMovieMotionCourse.IBend`). */
  export type IBend = IAutoMovieMotionCourse.IBend;

  /** One leg of a planned course (`IAutoMovieMotionCourse.ILegSpan`). */
  export type ILegSpan = IAutoMovieMotionCourse.ILegSpan;

  /**
   * A course made ready to sample: the fields the archetype rides read of
   * `IAutoMovieMotionCourse.IPlan`.
   */
  export interface IPlan {
    /**
     * The discriminator: a planned course, told from an unplanned one
     * (`ICourse.kind`) by it, so a ride taking either narrows by type, not by
     * which members it happens to have.
     */
    kind: "plan";

    /** The course, of legs or timed. */
    course: ICourse | ITimed;

    /** The path's length, metres. */
    length: number;

    /**
     * The film second the course ends: from 0, through any start second, to the
     * end.
     */
    duration: number;

    /** The greatest speed reached, metres per second. */
    peak: number;

    /**
     * Named instants in time order: `depart` where the course begins and `stop`
     * where it ends; without speed marks, `cruise` when the cruising speed is
     * reached and held and `brake` when the final braking starts, which on a
     * course too short to cruise is the peak; with speed marks, `leg<k>Start`
     * where the k-th leg from 1 begins after the first, and `stop<k>` and
     * `depart<k>` where the support stops at the end of the k-th leg and drives
     * on; `turn<k>Start` and `turn<k>End` for the k-th leg when it is a turn.
     */
    instants: readonly IPlanInstant[];

    /** Where the path bends, for the rides' limits. */
    bends: readonly IBend[];

    /**
     * Each leg's stretch of the path and the fastest it is taken, in the legs'
     * order; none for a timed course.
     */
    legSpans: readonly ILegSpan[];

    /**
     * The film second at which a distance along the path is first reached; a
     * distance before the start gives the start and one past the end the end.
     */
    when: (distance: number) => number;

    /**
     * The state at a second; before the course begins it is the start and after
     * it ends the end.
     */
    at: (seconds: number) => IState;
  }

  /**
   * The lean a single-track vehicle holds on its course: the angle from upright
   * at which gravity and the turn's centripetal pull balance.
   *
   * @param state The course's state.
   * @returns The lean, degrees, positive toward the vehicle's left; into a left
   *   turn going forward and, reversing, toward the path's left, which is the
   *   vehicle's right. Zero on a straight leg.
   */
  export function lean(state: IState): number {
    const balance: number =
      Math.atan(
        (state.speed * state.speed * state.curvature) /
          AutoMovieEngineGravity.STANDARD,
      ) / AutoMovieArchetypeUnits.DEGREE;
    return state.reverse ? -balance : balance;
  }

  /**
   * A course placement rolled about the direction the vehicle faces, for a
   * vehicle that leans.
   *
   * @param state The course's state.
   * @param degrees The lean, positive toward the vehicle's left.
   * @returns The root's placement: at the same point, facing the same way,
   *   leaned.
   */
  export function banked(state: IState, degrees: number): IAutoMovieTransform {
    return {
      translation: { ...state.placement.translation },
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(
          state.placement.rotation,
          AutoMovieEngineQuaternion.fromAxisAngle(
            { x: 0, y: 0, z: 1 },
            -degrees,
          ),
        ),
      ),
      scale: { ...AutoMovieArchetypeFrame.UNIT },
    };
  }

  /**
   * Admit a course for a single-track vehicle that cannot lean beyond a limit.
   *
   * @param archetype The name a refusal carries.
   * @param course The course, or its plan.
   * @param limit The greatest lean, degrees.
   * @throws {AutoMovieArchetypeRefusal} When a bend taken at the fastest its
   *   course lets it be taken needs more lean than the limit: without speed
   *   marks, at the turn's radius, giving the least radius at the cruising
   *   speed; with marks, at the mark that sets the leg's top speed, giving the
   *   fastest speed the turn allows; on a timed course, at the sample where the
   *   balance is worst, naming its second. As `plan` does for a malformed
   *   course.
   */
  export function admitLean(
    archetype: string,
    course: ICourse | IPlan,
    limit: number,
  ): void {
    const planned: IPlan =
      course.kind === "plan" ? course : plan(archetype, course);
    const tangent: number = Math.tan(limit * AutoMovieArchetypeUnits.DEGREE);
    for (const bend of planned.bends) {
      const least: number =
        (bend.speed * bend.speed) / (AutoMovieEngineGravity.STANDARD * tangent);
      if (bend.radius >= least) continue;

      // At the cruising speed the turn is what an author widens; at a mark or a timed sample, the speed is what they lower.
      if (bend.speedField === "course.cruise")
        throw new AutoMovieArchetypeRefusal({
          kind: "parameter",
          archetype,
          axis: bend.radiusField,
          value: bend.radius,
          feasible: { kind: "range", minimum: least, maximum: null, unit: "m" },
          reason: `a ${bend.radius} m turn at ${bend.speed} m/s leans the ${archetype} past ${limit} degrees`,
          fix: "widen the turn or lower the cruising speed",
        });
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype,
        axis: bend.speedField,
        value: bend.speed,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: Math.sqrt(
            AutoMovieEngineGravity.STANDARD * tangent * bend.radius,
          ),
          unit: "m/s",
        },
        reason: `a ${bend.radius} m bend at ${bend.speed} m/s at ${bend.seconds} s leans the ${archetype} past ${limit} degrees`,
        fix: "lower the speed there or widen the bend",
      });
    }
  }

  /**
   * Admit a course for a support that cannot follow a path tighter than a least
   * radius, such as a car at its steering lock.
   *
   * @param archetype The name a refusal carries.
   * @param planned The course's plan.
   * @param least The least radius the support follows, metres.
   * @param reason Why, as a refusal states it after the radius, such as `needs
   *   more steering than the car's lock gives`.
   * @throws {AutoMovieArchetypeRefusal} At the first bend tighter than `least`:
   *   its radius field with the least radius, naming the second on a timed
   *   course.
   */
  export function admitRadius(
    archetype: string,
    planned: IPlan,
    least: number,
    reason: string,
  ): void {
    for (const bend of planned.bends)
      if (bend.radius < least)
        throw new AutoMovieArchetypeRefusal({
          kind: "parameter",
          archetype,
          axis: bend.radiusField,
          value: bend.radius,
          feasible: { kind: "range", minimum: least, maximum: null, unit: "m" },
          reason: `a ${bend.radius} m ${bend.radiusField.startsWith("samples") ? `bend at ${bend.seconds} s` : "turn"} ${reason}`,
          fix: "widen the turn to at least the least radius",
        });
  }

  /**
   * A course of legs made ready to sample.
   *
   * @param archetype The name a refusal carries.
   * @param course The course.
   * @returns The plan; a course using none of the optional members plans to the
   *   same instants and states, bit for bit, as before they existed.
   * @throws {AutoMovieArchetypeRefusal} When the course has no leg, a length,
   *   radius, cruising speed or given rate is not positive, a rate is missing
   *   where the course speeds up or slows, a turn's angle is zero, a speed is
   *   negative, the speed marks do not give one per leg, `endSpeed` is given
   *   beside them, a mark or the end speed lies outside what its leg reaches
   *   from the speed before it (naming the reachable range), the start speed of
   *   a course without marks is above its cruising speed, or a pause is not
   *   positive or falls where the support does not stop.
   */
  export function plan(archetype: string, course: ICourse): IPlan {
    return ArchetypeCourseLegs.plan(archetype, course).plan;
  }

  /**
   * Admit a course for a support whose steering turns no faster than a bound,
   * such as a car's steering wheel under a driver's hands: the curvature may
   * not jump, and on a clothoid it may turn no faster in time than the bound at
   * the fastest speed the stretch is taken.
   *
   * @param archetype The name a refusal carries.
   * @param planned The course's engine plan
   *   (`AutoMovieEngineMotionCourse.plan`), which publishes its curvature steps
   *   and clothoid stretches.
   * @param bound The greatest rate of curvature in time, one over metres per
   *   second, positive.
   * @param reason Why, as a refusal states it after the stretch, such as `turns
   *   the steering wheel faster than a driver's hands`.
   * @throws {AutoMovieArchetypeRefusal} At the first curvature step, naming the
   *   leg after it and asking for a `transition`; else at the first clothoid
   *   whose curvature turns faster than the bound, naming its leg or
   *   `course.transition` with the shortest length that keeps within it.
   */
  export function admitSteering(
    archetype: string,
    planned: IAutoMovieMotionCourse.IPlan,
    bound: number,
    reason: string,
  ): void {
    const step: IAutoMovieMotionCourse.IStep | undefined = planned.steps[0];
    if (step !== undefined)
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype,
        axis: step.field,
        value: { before: step.before, after: step.after },
        feasible: null,
        reason: `the curvature jumps from ${step.before} to ${step.after} 1/m at ${step.seconds} s, which ${reason}`,
        fix: "give the course a transition, or join the legs with a clothoid",
      });
    for (const easement of planned.easements) {
      const rate: number = Math.abs(easement.curvatureRate) * easement.fastest;
      if (rate <= bound) continue;
      // The curvature change is fixed by the legs, so the stretch must lengthen in proportion to the rate; an inserted easement is half its transition.
      const share: number = easement.field === "course.transition" ? 2 : 1;
      const least: number = (share * easement.span * rate) / bound;
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype,
        axis: easement.field,
        value: share * easement.span,
        feasible: { kind: "range", minimum: least, maximum: null, unit: "m" },
        reason: `a ${easement.span} m clothoid at ${easement.fastest} m/s turns the curvature at ${rate} 1/(m s), which ${reason}`,
        fix: "lengthen the clothoid or the transition, or slow down there",
      });
    }
  }

  /**
   * A timed course passes through every position at its film second, with
   * continuous speed and heading. Equal consecutive positions hold at zero
   * speed. An interior hold requires a common arrival and departure direction
   * to preserve its standing pose.
   *
   * @param archetype The name a refusal carries.
   * @param samples The samples, at least two, their seconds strictly
   *   increasing.
   * @returns The plan; the rides read it like any course, and refuse it where
   *   it bends or goes faster than they allow, naming the second.
   * @throws {AutoMovieArchetypeRefusal} When there are fewer than two samples,
   *   seconds do not increase, or an interior hold cannot preserve its facing.
   */
  export function timed(archetype: string, samples: readonly ISample[]): IPlan {
    return ArchetypeCourseTimed.plan(archetype, samples);
  }

  /**
   * One element of `instants` of `IPlan`
   * (`IAutoMovieMotionCourse.IPlanInstant`).
   */
  export type IPlanInstant = IAutoMovieMotionCourse.IPlanInstant;
}
