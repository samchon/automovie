import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeRefusal } from "../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeTrajectory } from "../core/AutoMovieArchetypeTrajectory";
import { AutoMovieArchetypeEquineBank } from "./AutoMovieArchetypeEquineBank";
import type { AutoMovieArchetypeQuadruped } from "./AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedFooting } from "./AutoMovieArchetypeQuadrupedFooting";
import type { QuadrupedRidePose } from "../internal/quadruped-placement/QuadrupedRidePose";

/**
 * A horse's scramble up a steep bank on a supported route: on a face too steep
 * for its loaded hooves to walk, it climbs in bounds, both fores reaching up
 * the face together while the hinds push, then both hinds landing under the
 * body while the fores push, over the top edge onto the run-out.
 *
 * Each bound covers `bound` metres of the leg's trajectory distance. The fores
 * swing through the first half of a bound's time and stand through the second;
 * the hinds stand through the first half and swing through the second, so each
 * pair lands as the other leaves. Every foothold is the hoof's neutral point
 * under the trajectory's placement at its landing, laid on the authored footing,
 * and is held fixed in the world while it stands; a swing travels between its
 * two footholds, raised by `REACH` (fores) or `PUSH` (hinds) of the limb's
 * length clear of the face. A face whose hooves would hold walks; one steeper
 * than `AutoMovieArchetypeEquineBank.STEEPEST` is a fall; a bound that climbs
 * more than `CLIMB` of the fore limb's length is beyond its reach.
 */
export namespace AutoMovieArchetypeEquineScramble {
  /**
   * A fore swing's clearance of the face, shares of the fore limb's length:
   * authored, provisional, a reaching bound.
   */
  export const REACH: number = 0.3;

  /**
   * A hind swing's clearance of the face, shares of the hind limb's length:
   * authored, provisional.
   */
  export const PUSH: number = 0.15;

  /**
   * The most a bound may climb, shares of the fore limb's length: authored,
   * provisional, the fore's reach.
   */
  export const CLIMB: number = 0.5;

  /**
   * A swinging limb's extra carpus or hock fold at mid-swing, degrees:
   * authored, provisional.
   */
  export const FOLD: number = 40;

  /** A scramble up the steep face a trajectory leg climbs. */
  export interface IScramble {
    /** Selects this technique: a scramble up a bank. */
    kind: "bank-scramble";
    /**
     * The static friction coefficient between a loaded hoof and the face,
     * dimensionless, nonnegative.
     */
    friction: number;
    /** Where the friction comes from: a citation, or "authored". */
    source: string;
    /** Trajectory metres one bound covers, positive. */
    bound: number;
    /** Seconds the gait blends into the first bound, positive. */
    entry: number;
    /**
     * Seconds the last bound blends back into the gait on the run-out,
     * positive.
     */
    exit: number;
  }

  /** An admitted scramble on the film clock. */
  export interface IWindow {
    /** The film second the face begins. */
    from: number;
    /** The film second the face ends. */
    to: number;
    /** Seconds blending in. */
    entry: number;
    /** Seconds blending out. */
    exit: number;
    /** The film seconds bounding each bound, `from` first and `to` last. */
    bounds: readonly number[];
    /** The trajectory's body placement at a film second. */
    place: (t: number) => IAutoMovieTransform;
  }

  /**
   * Admit a scramble on one trajectory leg.
   *
   * @param archetype The source archetype's identity.
   * @param index The leg's index.
   * @param leg The leg.
   * @param technique The scramble.
   * @param legs The trajectory's leg count.
   * @param plan The trajectory plan.
   * @param footing The trajectory's authored footing.
   * @param reach The fore limb's length, metres.
   * @returns The window.
   * @throws {AutoMovieArchetypeRefusal} For a leg that is not a straight climb
   *   over footing with a run-out at its top, a face its hooves hold or one
   *   steeper than `AutoMovieArchetypeEquineBank.STEEPEST`, a bound climbing
   *   beyond `CLIMB` of the fore's reach, and overlapping blends.
   */
  export function admit(
    archetype: string,
    index: number,
    leg: AutoMovieArchetypeQuadruped.IRideLeg,
    technique: IScramble,
    legs: number,
    plan: AutoMovieArchetypeTrajectory.IPlan,
    footing: AutoMovieArchetypeQuadrupedFooting.IScene | undefined,
    reach: number,
  ): IWindow {
    function refuse(reason: string): never {
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype,
        axis: `legs[${index}].equineFootwork`,
        value: null,
        feasible: null,
        reason,
        fix: "Scramble a straight climb over authored footing, steeper than the face's friction holds and no steeper than the technique's bound, in bounds the fores reach, with a run-out leg at its top.",
      });
    }
    if (leg.kind !== "straight" || leg.reverse || (leg.rise ?? 0) <= 0)
      return refuse("A bank scramble needs a straight forward climb");
    if (footing === undefined)
      return refuse("A bank scramble needs the face as authored footing");
    if (index === legs - 1)
      return refuse("A bank scramble needs a run-out leg over the top edge");
    const { friction, bound, entry, exit } = technique;
    if (friction < 0 || technique.source.length === 0)
      return refuse(
        "A bank scramble states the face's friction and its source",
      );
    const grade: number = leg.rise! / leg.length;
    if (grade <= friction)
      return refuse(
        `The face's grade ${grade} is held by its friction ${friction}: the hooves do not slip, so the horse walks up it`,
      );
    if (grade > AutoMovieArchetypeEquineBank.STEEPEST)
      return refuse(
        `The face's grade ${grade} is steeper than a scramble's ${AutoMovieArchetypeEquineBank.STEEPEST}`,
      );
    if (bound <= 0 || bound > leg.length)
      return refuse("A bound covers a positive share of the face");
    if (grade * bound > CLIMB * reach)
      return refuse(
        `A bound climbs ${grade * bound} m, beyond the fores' reach of ${CLIMB * reach} m`,
      );
    const span: AutoMovieArchetypeTrajectory.ILegSpan = plan.legSpans[index]!;
    const from: number = plan.when(span.from);
    const to: number = plan.when(span.from + span.span);
    if (entry <= 0 || exit <= 0 || entry + exit > to - from)
      return refuse(
        "A bank scramble blends in and out over positive blends within the face",
      );
    const count: number = Math.max(1, Math.round(span.span / bound));
    const bounds: number[] = Array.from(
      { length: count + 1 },
      (_: unknown, k: number): number =>
        plan.when(span.from + (span.span * k) / count),
    );
    return {
      from,
      to,
      entry,
      exit,
      bounds,
      place: (t: number): IAutoMovieTransform =>
        plan.at(t).placement,
    };
  }

  /**
   * A hoof's goal while the horse scrambles: standing on its world foothold, or
   * swinging between two, raised clear of the face.
   *
   * @param windows The admitted scrambles.
   * @param fore Whether the hoof is a fore.
   * @param neutral The hoof's neutral point, model metres.
   * @param attachment The limb's attachment, model metres, whose height over
   *   the hoof is the limb's length.
   * @param footing The trajectory's prepared footing.
   * @returns The reader of the film second, the gait's goal for the hoof and the
   *   body's world placement: the goal, the gait's outside a scramble.
   */
  export function prepareGoal(
    windows: readonly IWindow[],
    fore: boolean,
    neutral: IAutoMovieVector3,
    attachment: IAutoMovieVector3,
    footing: AutoMovieArchetypeQuadrupedFooting.IPlan | undefined,
    fixedFooting: boolean = false,
  ): (
    t: number,
    goal: QuadrupedRidePose.IGoal,
    placement: IAutoMovieTransform,
  ) => QuadrupedRidePose.IGoal {
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const length: number = attachment.y - neutral.y;
    if (windows.length === 0 || footing === undefined)
      return (_t, goal): QuadrupedRidePose.IGoal => goal;
    const ground: AutoMovieArchetypeQuadrupedFooting.IPlan = footing;
    const height: number = (fore ? REACH : PUSH) * length;
    const spans: readonly ISpan[] = windows.map(
      (window: IWindow): ISpan => ({
        start: window.from,
        end: window.to,
        window,
        bounds: window.bounds.slice(0, -1).map((start, index) => {
          const end: number = window.bounds[index + 1]!;
          const middle: number = (start + end) / 2;
          const release: number = fore
            ? Math.max(window.from, start - (end - start) / 2)
            : start;
          const landing: number = fore ? middle : end;
          const from: ReadLanding = prepareLanding(window, release);
          const to: ReadLanding = prepareLanding(window, landing);
          const standing: ReadLanding = fore ? to : from;
          return {
            start,
            end,
            middle,
            swing: preparePath(from, to),
            standing: preparePath(standing),
          };
        }),
        after: AutoMovieEngineKeyframeSearch.prepareFirstAfter(
          window.bounds.length,
          (index: number): number => window.bounds[index]!,
        ),
      }),
    );
    const holding: (t: number) => ISpan | undefined =
      AutoMovieEngineKeyframeSearch.prepareFirstContaining(spans);
    return (
      t: number,
      goal: QuadrupedRidePose.IGoal,
      placement: IAutoMovieTransform,
    ): QuadrupedRidePose.IGoal => {
      // A window holds the seconds strictly inside both of its ends.
      const span: ISpan | undefined = holding(t);
      if (span === undefined || t <= span.start) return goal;
      const window: IWindow = span.window;
      const amount: number = share(
        Math.min(
          1,
          (t - window.from) / window.entry,
          (window.to - t) / window.exit,
        ),
      );
      const { bounds } = span;
      const k: number = Math.min(
        bounds.length - 1,
        Math.max(0, span.after(t) - 1),
      );
      const bound: IBound = bounds[k]!;
      const { start, end, middle }: IBound = bound;
      // A fore stands from a bound's middle to its end and swings from its start to its middle; a hind the other way round.
      const swinging: boolean = fore ? t < middle : t >= middle;
      const ratio: number = swinging
        ? (t - (fore ? start : middle)) / (end - start) / 0.5
        : 0;
      const path: IPath = (swinging ? bound.swing : bound.standing)();
      const world: IAutoMovieVector3 = path.point(ratio);
      const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
        placement.rotation,
      );
      const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(world, placement.translation),
      );
      const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        path.normal(ratio),
      );
      const arc: number = Math.sin(Math.PI * Math.min(1, Math.max(0, ratio)));
      const lift: number = swinging ? height * arc : 0;
      const fold: number = swinging ? FOLD * arc : 0;
      const x: number = goal.x ?? neutral.x;
      return {
        ...goal,
        x: x + (local.x - x) * amount,
        z: goal.z + (local.z - goal.z) * amount,
        orientation: AutoMovieEngineQuaternion.prepareSlerp(
          goal.orientation ?? AutoMovieEngineQuaternion.identity(),
          AutoMovieEngineQuaternion.multiply(
            inverse,
            path.rotation(ratio),
          ),
        )(amount),
        surface: {
          point: local,
          normal: AutoMovieEngineQuaternion.rotateVector(inverse, normal),
        },
        lift: goal.lift + (lift - goal.lift) * amount,
        fold: goal.fold + (fold - goal.fold) * amount,
      };
    };

    function prepareLanding(window: IWindow, time: number): ReadLanding {
      function land(): AutoMovieArchetypeQuadrupedFooting.ILanding {
        const placed: IAutoMovieTransform = window.place(time);
        return ground.landing(
          AutoMovieEngineVector3.add(
            placed.translation,
            AutoMovieEngineQuaternion.rotateVector(placed.rotation, neutral),
          ),
          placed.rotation,
        );
      }
      if (!fixedFooting) return land;
      try {
        const landing: AutoMovieArchetypeQuadrupedFooting.ILanding = land();
        return () => landing;
      } catch (error) {
        // A future foothold can refuse only when its swing or stance is read.
        return () => {
          throw error;
        };
      }
    }

    function preparePath(from: ReadLanding, to?: ReadLanding): () => IPath {
      function path(): IPath {
        const first: AutoMovieArchetypeQuadrupedFooting.ILanding = from();
        const last: AutoMovieArchetypeQuadrupedFooting.ILanding = to?.() ?? first;
        return {
          point: AutoMovieEngineVector3.prepareLerp(first.point, last.point),
          normal: AutoMovieEngineVector3.prepareLerp(first.normal, last.normal),
          rotation: AutoMovieEngineQuaternion.prepareSlerp(
            first.rotation,
            last.rotation,
          ),
        };
      }
      if (!fixedFooting) return path;
      try {
        const prepared: IPath = path();
        return () => prepared;
      } catch (error) {
        return () => {
          throw error;
        };
      }
    }
  }

  /*
   * A window's span, with the search of its bounds.
   */
  interface ISpan extends AutoMovieEngineKeyframeSearch.IInterval {
    window: IWindow;
    bounds: readonly IBound[];
    after: (t: number) => number;
  }

  type ReadLanding = () => AutoMovieArchetypeQuadrupedFooting.ILanding;

  interface IBound {
    start: number;
    end: number;
    middle: number;
    swing: () => IPath;
    standing: () => IPath;
  }

  interface IPath {
    point: (ratio: number) => IAutoMovieVector3;
    normal: (ratio: number) => IAutoMovieVector3;
    rotation: (ratio: number) => IAutoMovieQuaternion;
  }
}
