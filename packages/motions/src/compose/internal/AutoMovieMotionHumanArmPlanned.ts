import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanArmGeometry } from "../../posture/internal/HumanArmGeometry";
import { HumanArmSeed } from "../../posture/internal/HumanArmSeed";
import type { HumanArmTrajectory } from "../../posture/internal/HumanArmTrajectory";
import { HumanArmTrajectoryContext } from "../../posture/internal/HumanArmTrajectoryContext";
import { HumanArmTrajectoryRetime } from "../../posture/internal/HumanArmTrajectoryRetime";
import { HumanArmTrajectoryTerms } from "../../posture/internal/HumanArmTrajectoryTerms";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { prepareHumanPostureProjection } from "../../posture/internal/prepareHumanPostureProjection";
import { AutoMovieMotionHumanArmCourse } from "./AutoMovieMotionHumanArmCourse";
import { AutoMovieMotionHumanArmObservation } from "./AutoMovieMotionHumanArmObservation";
import { AutoMovieMotionHumanArmPlannedData } from "./AutoMovieMotionHumanArmPlannedData";
import { motionHumanArmPlannedChoice } from "./motionHumanArmPlannedChoice";
import { motionHumanArmPlannedProblem } from "./motionHumanArmPlannedProblem";
import { motionHumanArmPlannedReads } from "./motionHumanArmPlannedReads";
import { motionHumanArmPlannedSolve } from "./motionHumanArmPlannedSolve";
import { motionHumanArmStated } from "./motionHumanArmStated";

/*
 * An arm's whole action planned as one trajectory (`HumanArmTrajectory`): its
 * reach from rest, its hold on the goal's site and its return, read off the
 * posture so far and solved once, alone or with the other arm of the same
 * span.
 */
export namespace AutoMovieMotionHumanArmPlanned {
  /*
   * The group of a plan whose solve refused (`within`).
   */
  export interface IRefusal {
    /*
     * The refusing group's handover key (`IWarm`'s key with its ordinal);
     * absent until a group of the plan refuses.
     */
    group?: string;

    /*
     * What that group's solve threw.
     */
    error?: unknown;
  }

  /*
   * One instant of a hold to check: the arms holding there and the second.
   */
  export interface IStill {
    /*
     * The arms, each with its goal on its hold at the second.
     */
    carries: readonly IAutoMovieMotionHumanArmPlanned.IPlanned[];

    /*
     * The second, the plan's own.
     */
    seconds: number;
  }

  /*
   * The least waypoints a second of a reach, a return or a hold: a site moving
   * as fast as a daily reach's peak travels at most `SPACING` between two of
   * them.
   */
  export const LEAST: number = Math.ceil(
    AutoMovieMotionHumanArmPlannedData.PEAK /
      AutoMovieMotionHumanArmPlannedData.SPACING,
  );

  /*
   * A group for arms moved together.
   * Parameter handover: The action's handover between its plans
   * (`IHumanActionContext.handover`): the group reads the last plan's
   * solutions from it and writes its own into it. Absent, the group takes the
   * handover of the action whose plan is in scope (`within`), and hands
   * nothing on outside one.
   * Parameter stretches: Whether the group's span is its law's own, lengthened by a
   * slower tempo (`ITogether.stretches`).
   * Parameter tempo: The explicit replanning multiplier on elapsed time, 1 by
   * default.
   * Returns: The empty group.
   */
  export function together(
    handover?: IAutoMovieMotionHumanActionContext.IHandover,
    stretches?: boolean,
    tempo?: number,
  ): IAutoMovieMotionHumanArmPlanned.ITogether {
    // Inside an action's plan (`within`) every group takes the action's
    // handover and its place among the plan's groups, whether or not its
    // law names the handover.
    const handed: IAutoMovieMotionHumanActionContext.IHandover | undefined =
      handover ?? scope?.handover;
    const ordinal: number | undefined =
      scope === undefined ? undefined : scope.made++;
    return {
      carries: [],
      ...(handed?.warm === undefined ? {} : { warm: handed.warm }),
      ...(handed === undefined ? {} : { last: handed.last }),
      ...(stretches === true ? { stretches } : {}),
      ...(tempo === undefined ? {} : { tempo }),
      ...(ordinal === undefined ? {} : { ordinal }),
    };
  }

  /*
   * Run one plan of an action with its handover in scope: every group the plan
   * makes (`together`, the default group of a carry included) reads the
   * action's last plan's solutions and writes its own, keyed by its place among
   * the plan's groups, so a replan at a slower time (`HumanPerformanceTempo`)
   * starts each solve where the last plan's ended. Scopes nest: an inner plan's
   * groups are its own, and the enclosing scope is restored on return or throw.
   * A group of the plan whose solve refuses names itself in `refusal`, so the
   * replan can tell one group's need from another's.
   * Parameter handover: The action's handover (`IHumanActionContext.handover`);
   * absent, the plan runs with no scope.
   * Parameter run: The plan.
   * Parameter refusal: Where the group whose solve refused is named; absent, none
   * is named.
   * Returns: What the plan returns.
   */
  export function within<T>(
    handover: IAutoMovieMotionHumanActionContext.IHandover | undefined,
    run: () => T,
    refusal?: IRefusal,
  ): T {
    if (handover === undefined) return run();
    const enclosing: IScope | undefined = scope;
    scope = {
      handover,
      made: 0,
      ...(refusal === undefined ? {} : { refusal }),
    };
    try {
      return run();
    } finally {
      scope = enclosing;
    }
  }

  /*
   * A choice of goals' families decided above the plans that read them
   * (`decided`): a plan whose every family it names reads its goals at these
   * values and searches none of them.
   */
  export interface IDecision {
    /*
     * The values, by the families' keys.
     */
    values: ReadonlyMap<string, readonly number[]>;

    /*
     * Whether this is a trial of the choice: each such plan admits its laid
     * course by the admission its own search reads, or refuses, with no
     * solve.
     */
    trial: boolean;
  }

  /*
   * Run plans with their goals' families decided above them: a plan of
   * several courses of one arm (`courseArmGoal.transports`) chooses all of
   * its courses' families as one, a choice admitted only where every course
   * is (a pinch's turn that leaves the palm grip no admitted turn is no
   * choice), and lays each course at it. Scopes nest, and the enclosing one is
   * restored on return or throw.
   * Parameter decision: The choice.
   * Parameter run: The plans.
   * Returns: What `run` returns.
   */
  export function decided<T>(decision: IDecision, run: () => T): T {
    const enclosing: IDecision | undefined = current;
    current = decision;
    try {
      return run();
    } finally {
      current = enclosing;
    }
  }

  /*
   * The span a carry's weight states, its four instants read off the weight's
   * crossings of 0 and 1 (`motionHumanArmStated`, which states the
   * precision and the weights that state no span). The alias transforms no
   * input and adds no state.
   */
  export const stated: typeof motionHumanArmStated = motionHumanArmStated;

  /*
   * Physical reach-duration observation, shared with touch-law planning.
   *
   * AutoMovieMotionHumanArmObservation.reaching owns the unchanged actual arc
   * samples, speed bound and result in seconds. The alias transforms no input
   * and adds no wrapper, evaluated result or retained query state.
   */
  export const reaching: typeof AutoMovieMotionHumanArmObservation.reaching =
    AutoMovieMotionHumanArmObservation.reaching;

  /*
   * Whether the arms can hold at one instant: the course's own still problem
   * there (`HumanArmSeed.held`), on the bases, sites and starts the course
   * would read at that instant (`planned` with `still`), so what a law admits
   * by it is what the course can place.
   * Parameter body: The body.
   * Parameter still: The arms and the second.
   * Parameter before: The prefix posture at any second, the arms' goals read off
   * it.
   * Returns: Whether a configuration holds every hand on its site with every
   * arm clear there.
   */
  export function stands(
    body: IAutoMovieMotionHumanBody,
    still: IStill,
    before: IAutoMovieMotionHumanActionPlan["posture"],
  ): boolean {
    const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
      start: still.seconds - STEP,
      ready: still.seconds,
      relax: still.seconds,
      end: still.seconds + STEP,
    };
    try {
      planned(
        body,
        span,
        still.carries.map(
          (
            c: IAutoMovieMotionHumanArmPlanned.IPlanned,
          ): IAutoMovieMotionHumanArmPlanned.IPlanned => ({ ...c, span }),
        ),
        before,
        undefined,
        undefined,
        true,
      );
      return true;
    } catch (error: unknown) {
      if (error instanceof AutoMovieMotionHumanRefusal) return false;
      throw error;
    }
  }
  /*
   * Arms solved as one trajectory problem over their span
   * (`HumanArmTrajectory`), against the posture so far with every one of them
   * left out: a carry's, and a whole-body law's that writes its arms itself (a
   * gesture).
   *
   * Every goal is read as the plan perceives it (`ICarry.perceived`), so a goal
   * on another person reads them where the performer saw them when the plan
   * starts, never at a later second.
   *
   * The waypoints: the reach and the return spaced by the arc their blend
   * covers (`SPACING` of the farthest probe's travel, between `1 / LEAST` and a
   * frame), the hold at the least spacing (`LEAST` a second, the rate a site at
   * a daily reach's peak speed moves `SPACING` at), and every knot of the span
   * (`ISpan.knots`, an instant that carries a pose constraint) a waypoint of
   * its own; the solve then splits every interval that does not bound its
   * site's path or its probes' clearance (`HumanArmRefine`), down to the frame
   * grid at the finest, so a still hold keeps few waypoints and a stroke as
   * many as its motion needs. On the hold each arm's site is its goal's contact
   * in the world; a site on a segment of another arm of the group rides that
   * arm as it is solved.
   * Parameter body: The body.
   * Parameter span: The span's instants.
   * Parameter carries: The arms.
   * Parameter before: The prefix posture at any second, accepting this same-body
   * plan's synchronous FK/ROM loans through the shared posture signature.
   * Parameter plan: The group's handover: its `warm` read for an earlier plan's
   * solution of these arms, its `last` written with this plan's own when the
   * optimiser ran, or with the path a refusal for time was reached at
   * (`IMirrorTold.state`), which the replan at the slower time starts from.
   * Absent, nothing is read or kept.
   * Parameter inheritedPace: Exact original group pace, supplied only for a trial
   * of one member.
   * Parameter still: Whether only the hold's instant (`span.ready`) is solved as
   * the course's still problem, refusing as the course would there, and no
   * course is laid (`stands`).
   * Returns: Each arm's trajectory.
   * When no trajectory meets the constraints
   * (`HumanArmTrajectory.solve`).
   */
  export function planned(
    body: IAutoMovieMotionHumanBody,
    span: IAutoMovieMotionHumanArmPlanned.ISpan,
    carries: readonly IAutoMovieMotionHumanArmPlanned.IPlanned[],
    before: IAutoMovieMotionHumanActionPlan["posture"],
    plan?: Pick<IAutoMovieMotionHumanArmPlanned.ITogether, PlannedPlan>,
    inheritedPace?: (seconds: number) => number,
    still?: boolean,
  ): Map<AutoMovieHumanSide, IAutoMovieMotionHumanArmTrajectory.Played> {
    const resolution: ReturnType<typeof prepareHumanPoseResolution> =
      prepareHumanPoseResolution();
    const projection: ReturnType<typeof prepareHumanPostureProjection> =
      prepareHumanPostureProjection(body);
    const written: motionHumanArmPlannedReads.IReads =
      motionHumanArmPlannedReads({
        body,
        span,
        carries,
        before,
        resolution,
        projection,
      });
    // The readings and the problem at a choice of the goals' families'
    // values, the law's own goals where none is given.
    function readAt(choice?: ReadonlyMap<string, readonly number[]>): IChosen {
      const reads: motionHumanArmPlannedReads.IReads =
        choice === undefined
          ? written
          : motionHumanArmPlannedReads({
              body,
              span,
              carries,
              before,
              resolution,
              projection,
              choice,
              known: written.read,
            });
      return {
        reads,
        readers: motionHumanArmPlannedProblem({
          body,
          span,
          carries,
          at: reads.at,
          aimed: reads.aimed,
          base: reads.base,
          holding: reads.holding,
          travel: reads.travel,
          resolution,
          least: LEAST,
          spacing: AutoMovieMotionHumanArmPlannedData.SPACING,
        }),
      };
    }
    // The course an animation system lays (`AutoMovieMotionHumanArmCourse`)
    // on a reading, kept when the model's own reading admits it; otherwise
    // the optimiser's seed.
    function lay(
      chosen: IChosen,
    ): ReturnType<typeof AutoMovieMotionHumanArmCourse.course> {
      return AutoMovieMotionHumanArmCourse.course(
        {
          body,
          span,
          tempo: plan?.tempo,
          arms: carries,
          at: chosen.reads.at,
          aimed: chosen.reads.aimed,
          problem: chosen.readers.problem,
          resolution,
        },
        inheritedPace,
      );
    }
    // A still check (`stands`) solves the hold's one instant as the course's
    // own still problem (`HumanArmSeed.held`), on the course's own bases and
    // sites, from each arm's own fit there, and lays no course; it refuses
    // as the course would there.
    function stands(chosen: IChosen): void {
      const instants: number[] = [span.start, span.ready, span.end];
      const read: HumanArmTrajectory.IProblem =
        chosen.readers.problem(instants);
      const context: ReturnType<
        ReturnType<typeof HumanArmTrajectoryContext.prepare>
      > = HumanArmTrajectoryContext.prepare(
        body,
        carries.map(
          (c: IAutoMovieMotionHumanArmPlanned.IPlanned): AutoMovieHumanSide =>
            c.side,
        ),
      )(read);
      HumanArmSeed.held(
        read,
        context,
        carries.map(
          (
            c: IAutoMovieMotionHumanArmPlanned.IPlanned,
            a: number,
          ): number[][] =>
            instants.map((t: number): number[] =>
              HumanArmGeometry.encode(
                context.setups[a]!,
                t === span.ready ? chosen.reads.fitted(a, t) : c.rest,
              ),
            ),
        ),
      );
    }
    // The goals' families at the hold's first instant, by key: the planner,
    // not the law, chooses within them by its own admission, the still check
    // or the laid course (`motionHumanArmPlannedChoice`), and tells each
    // family its choice.
    const families: Map<string, IAutoMovieHumanLimbGoal.IFamily> = new Map();
    carries.forEach(
      (_: IAutoMovieMotionHumanArmPlanned.IPlanned, a: number): void => {
        const family: IAutoMovieHumanLimbGoal.IFamily | undefined =
          written.aimed(a, span.ready).family;
        if (family !== undefined && !families.has(family.key))
          families.set(family.key, family);
      },
    );
    let chosen: IChosen;
    let laid: ReturnType<typeof AutoMovieMotionHumanArmCourse.course>;
    // A choice decided above this plan (`decided`) for every one of its
    // families is read, not searched.
    const decision: IDecision | undefined = current;
    const fixed: IDecision | undefined =
      decision !== undefined &&
      families.size > 0 &&
      [...families.keys()].every((key: string): boolean =>
        decision.values.has(key),
      )
        ? decision
        : undefined;
    if (families.size === 0) {
      chosen = readAt();
      if (still === true) {
        stands(chosen);
        return new Map();
      }
      laid = lay(chosen);
    } else {
      // Three readings are kept, the only ones the plan reads again: the
      // latest, the preferred values (read first, and taken again where no
      // other value admits) and the latest admitted choice (the search's
      // answer, which its bisection reads before the refused points it ends
      // on). A kept reading of every choice would hold every course it laid.
      const kept: Map<string, ITrial> = new Map();
      const preferredKey: string = JSON.stringify([
        ...motionHumanArmPlannedChoice.preferred(families),
      ]);
      let latestKey: string | undefined;
      let admittedKey: string | undefined;
      const keyOf = (choice: ReadonlyMap<string, readonly number[]>): string =>
        JSON.stringify([...choice]);
      const trial = (
        choice: ReadonlyMap<string, readonly number[]>,
      ): ITrial => {
        const key: string = keyOf(choice);
        const known: ITrial | undefined = kept.get(key);
        if (known !== undefined) return known;
        let found: ITrial;
        const reading: IChosen = readAt(choice);
        try {
          if (still === true) {
            stands(reading);
            found = { chosen: reading, laid: undefined };
          } else found = { chosen: reading, laid: lay(reading) };
        } catch (error: unknown) {
          if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
          found = { chosen: reading, laid: undefined, refused: error };
        }
        latestKey = key;
        kept.set(key, found);
        for (const held of [...kept.keys()])
          if (held !== latestKey && held !== preferredKey && held !== admittedKey)
            kept.delete(held);
        return found;
      };
      // The course is admitted where it is laid admitted, or where its
      // reading misses no term but its speed past the model's tolerance
      // (`IEvaluation.placement`) and the planner's own retime along its path
      // (TOPP-RA, `HumanArmTrajectoryRetime.timing`) gives it that pace within
      // its span, as the solve retimes such a course in place
      // (`planHumanArmTrajectory`). A speed the span cannot give is the
      // choice's to find elsewhere, not a replan's to stretch.
      function admitted(tried: ITrial): boolean {
        if (still === true) return tried.refused === undefined;
        const laid: ReturnType<typeof AutoMovieMotionHumanArmCourse.course> =
          tried.laid;
        if (laid === undefined) return false;
        if (laid.admitted) return true;
        if (
          (laid.read.evaluation?.placement.value ?? Infinity) >
          HumanArmTrajectoryTerms.TOLERANCE
        )
          return false;
        const context: (typeof laid.read)["context"] = laid.read.context;
        const timing: HumanArmTrajectoryRetime.ITiming =
          HumanArmTrajectoryRetime.timing(context, laid.read.x);
        return (
          timing.status === "ok" &&
          timing.timed.times[timing.timed.times.length - 1]! <=
            context.times[context.n - 1]! - context.times[0]!
        );
      }
      // Every family at its preferred values where the plan admits them: the
      // plan's own admission there is its solve, which a laid course only
      // screens for. Where the laid course misses but the solve admits the
      // preferred values, the search would read every other value on lays the
      // solve would have refined, then fall back to the preferred values and
      // solve them; so the solve is tried there first, and the search runs
      // only where it refuses.
      if (fixed === undefined && still !== true) {
        const first: Map<string, number[]> =
          motionHumanArmPlannedChoice.preferred(families);
        for (const [key, family] of families) family.choose(first.get(key)!);
        const tried: ITrial = trial(first);
        if (tried.refused === undefined && !admitted(tried)) {
          // A refused attempt leaves the record of the refusing group as it
          // was (`within`): the plan's refusal is the final solve's.
          const record: IRefusal | undefined = scope?.refusal;
          const kept: IRefusal | undefined =
            record === undefined ? undefined : { ...record };
          try {
            return solve(tried.chosen, tried.laid);
          } catch (error: unknown) {
            if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
            if (record !== undefined) {
              delete record.group;
              delete record.error;
              Object.assign(record, kept);
            }
          }
        }
      }
      const values: Map<string, number[]> =
        fixed !== undefined
          ? new Map(
              [...families.keys()].map((key: string): [string, number[]] => [
                key,
                [...fixed.values.get(key)!],
              ]),
            )
          : motionHumanArmPlannedChoice(
              families,
              (choice: ReadonlyMap<string, readonly number[]>): boolean => {
                const admits: boolean = admitted(trial(choice));
                if (admits) admittedKey = keyOf(choice);
                return admits;
              },
            ).values;
      for (const [key, family] of families) family.choose(values.get(key)!);
      const taken: ITrial = trial(values);
      if (taken.refused !== undefined) throw taken.refused;
      // A trial of a choice decided above admits this course by the same
      // admission its own search reads, or refuses it, with no solve.
      if (fixed?.trial === true && !admitted(taken))
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: [...families.keys()].join(","),
          value: "decided",
          feasible: { kind: "alternatives", values: [] },
          reason:
            "the course laid at the plan's choice of its goals is not admitted",
          fix: "choose the plan's goals elsewhere in their families",
        });
      if (still === true) return new Map();
      chosen = taken.chosen;
      laid = taken.laid;
    }
    return solve(chosen, laid);

    /*
     * The plan solved on a reading and its laid course.
     */
    function solve(
      chosen: IChosen,
      laid: ReturnType<typeof AutoMovieMotionHumanArmCourse.course>,
    ): ReturnType<typeof motionHumanArmPlannedSolve> {
      const {
        without,
        read,
        aimed,
        fitted,
        bases,
        fingers,
      }: motionHumanArmPlannedReads.IReads = chosen.reads;
      const {
        times,
        waypoints,
        problem,
        guess,
      }: motionHumanArmPlannedProblem.IReaders = chosen.readers;
      return motionHumanArmPlannedSolve({
        body,
        span,
        carries,
        plan,
        laid,
        fitted,
        aimed,
        without,
        read,
        bases,
        fingers,
        times,
        waypoints,
        problem,
        guess,
        refusal: (): IRefusal | undefined => scope?.refusal,
        planned,
      });
    }
  }

  /*
   * Observed target motion since the plan perceived it, in world metres.
   *
   * AutoMovieMotionHumanArmObservation.moved owns the original same-base
   * perceived/current site comparison and its error/contact/base result. This
   * alias adds no wrapper or retained observation state.
   */
  export const moved: typeof AutoMovieMotionHumanArmObservation.moved =
    AutoMovieMotionHumanArmObservation.moved;

  /*
   * The plan in scope, while one runs (`within`).
   */
  let scope: IScope | undefined;

  /*
   * The choice decided above the plans running, while one is (`decided`).
   */
  let current: IDecision | undefined;

  /*
   * The plan in scope (`within`): its action's handover, how many groups it has
   * made and where a refusing group is named.
   */
  interface IScope {
    /*
     * The action's handover.
     */
    handover: IAutoMovieMotionHumanActionContext.IHandover;

    /*
     * The groups the plan has made so far.
     */
    made: number;

    /*
     * Where a refusing group is named.
     */
    refusal?: IRefusal;
  }
}

/*
 * The spacing of the trajectory's waypoints, seconds at most: the frame grid
 * (`AutoMovieMotionHumanArmCourse.STEP`).
 */
const STEP: number = AutoMovieMotionHumanArmCourse.STEP;

/*
 * The alternatives of `PlannedPlan`'s site.
 */
type PlannedPlan = "warm" | "last" | "stretches" | "tempo" | "ordinal";

/*
 * A plan's readings and problem at one choice of its goals' families.
 */
interface IChosen {
  /*
   * The readings.
   */
  reads: motionHumanArmPlannedReads.IReads;

  /*
   * The problem's readers on them.
   */
  readers: motionHumanArmPlannedProblem.IReaders;
}

/*
 * A choice's readings and the course laid on them, or the refusal laying it
 * gave.
 */
interface ITrial {
  /*
   * The readings.
   */
  chosen: IChosen;

  /*
   * The course, none where none was laid.
   */
  laid: ReturnType<typeof AutoMovieMotionHumanArmCourse.course>;

  /*
   * The refusal laying the course gave, if any.
   */
  refused?: AutoMovieMotionHumanRefusal;
}
