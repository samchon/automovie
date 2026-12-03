import { placeHumanArmFamily } from "./placeHumanArmFamily";
import type { IHumanArmPlannedReadsArm } from "./IHumanArmPlannedReadsArm";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareEncodeHumanArm } from "../../posture/internal/prepareEncodeHumanArm";
import { prepareFitHumanLimb } from "../../posture/internal/prepareFitHumanLimb";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { HumanArmSeed } from "../../posture/internal/HumanArmSeed";
import type { HumanArmTrajectory } from "../../posture/internal/HumanArmTrajectory";
import { HumanArmTrajectoryRetime } from "../../posture/internal/HumanArmTrajectoryRetime";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../posture/internal/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { prepareHumanArmTrajectoryTrajectory } from "./prepareHumanArmTrajectoryTrajectory";
import { HUMAN_ARM_PLANNED_PEAK } from "./HUMAN_ARM_PLANNED_PEAK";
import { HUMAN_ARM_PLANNED_SPACING } from "./HUMAN_ARM_PLANNED_SPACING";
import { HUMAN_ARM_PLANNED_STEP } from "./HUMAN_ARM_PLANNED_STEP";
import { motionHumanArmPlannedChoice } from "./motionHumanArmPlannedChoice";
import type { IHumanArmPlannedChoice } from "./IHumanArmPlannedChoice";
import { motionHumanArmPlannedProblem } from "./motionHumanArmPlannedProblem";
import { motionHumanArmPlannedReads } from "./motionHumanArmPlannedReads";
import { motionHumanArmPlannedSolve } from "./motionHumanArmPlannedSolve";
import { humanArmPlannedChoicePreferred } from "./humanArmPlannedChoicePreferred";
import type { IHumanArmPlannedProblemReaders } from "./IHumanArmPlannedProblemReaders";
import type { IHumanArmPlannedReads } from "./IHumanArmPlannedReads";
import type { HumanArmTrajectoryModel } from "../../posture/internal/HumanArmTrajectoryModel";
import type { IHumanArmTrajectoryContextProblem } from "../../posture/internal/IHumanArmTrajectoryContextProblem";
import { prepareHumanArmTrajectoryContext } from "../../posture/internal/HumanArmTrajectoryContext";

/*
 * An arm's whole action planned as one trajectory (`HumanArmTrajectory`): its
 * reach from rest, its hold on the goal's site and its return, read off the
 * posture so far and solved once, alone or with the other arm of the same
 * span.
 */

/*
 * The group of a plan whose solve refused (`within`).
 */
export interface IHumanArmPlannedRefusal {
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
export interface IHumanArmPlannedStill {
  /*
   * The arms, each with its goal on its hold at the second.
   */
  carries: readonly IAutoMovieMotionHumanArmPlanned.IPlanned[];

  /*
   * The instant's time, seconds, the plan's own.
   */
  time: number;
}

/*
 * The least waypoints a second of a reach, a return or a hold: a site moving
 * as fast as a daily reach's peak travels at most `SPACING` between two of
 * them.
 */
export const HUMAN_ARM_PLANNED_LEAST: number = Math.ceil(
  HUMAN_ARM_PLANNED_PEAK / HUMAN_ARM_PLANNED_SPACING,
);

/*
 * A group for arms moved together.
 * Parameter handover: The action's handover between its plans
 * (`IHumanActionContext.handover`): the group reads the last plan's
 * solutions from it and writes its own into it. Absent, the group hands
 * nothing on.
 * Parameter stretches: Whether the group's span is its law's own, lengthened by a
 * slower tempo (`ITogether.stretches`).
 * Parameter tempo: The explicit replanning multiplier on elapsed time, 1 by
 * default.
 * Parameter ordinal: The group's place among its plan's groups, which keys what
 * it hands on; absent, it is keyed by its arms alone.
 * Returns: The empty group.
 */
export function humanArmPlannedTogether(
  handover?: IAutoMovieMotionHumanActionContext.IHandover,
  stretches?: boolean,
  tempo?: number,
  ordinal?: number,
): IAutoMovieMotionHumanArmPlanned.ITogether {
  const index: number | undefined = ordinal ?? handover?.next();
  let members: number = 0;
  return {
    nextMember: (): number => members++,
    ...(handover === undefined ? {} : { warm: handover.warm, last: handover.last }),
    ...(handover?.refuse === undefined ? {} : { refuse: handover.refuse }),
    ...(stretches === true ? { stretches } : {}),
    ...(tempo === undefined ? {} : { tempo }),
    ...(index === undefined ? {} : { ordinal: index }),
  };
}

/*
 * A choice of goals' families decided above the plans that read them: a plan
 * of several trajectories of one arm (`trajectoryArmGoal.transports`) chooses all
 * of its trajectories' families as one, a choice admitted only where every
 * trajectory is (a pinch's turn that leaves the palm grip no admitted turn is no
 * choice), and lays each trajectory at it. A plan whose every family it names
 * reads its goals at these values and searches none of them.
 */
export interface IHumanArmPlannedDecision {
  /*
   * The families decided.
   */
  families: readonly IAutoMovieHumanLimbGoal.IFamily[];

  /*
   * Each family's values, in the families' order.
   */
  values: readonly (readonly number[])[];

  /*
   * Whether this is a trial of the choice: each such plan admits its laid
   * trajectory by the admission its own search reads, or refuses, with no
   * solve.
   */
  trial: boolean;

  /* A laid route must pass its own certificate at the authored times. */
  certificateOnly?: boolean;

  /* The prepared arm and digits of an unchanged span in this placement. */
  transport?: {
    replay?: readonly IAutoMovieMotionHumanArmTrajectory.Played[];
    remember?: (
      played: readonly IAutoMovieMotionHumanArmTrajectory.Played[],
    ) => void;
  };
}

/*
 * Whether the arms can hold at one instant: the trajectory's own still problem
 * there (`HumanArmSeed.held`), on the bases, sites and starts the trajectory
 * would read at that instant (`planned` with `still`), so what a law admits
 * by it is what the trajectory can place.
 * Parameter body: The body.
 * Parameter still: The arms and the instant.
 * Returns: The reader, at the prefix posture at any time, the arms' goals read
 * off it, of whether a configuration holds every hand on its site with every arm
 * clear there.
 */
export function prepareHumanArmPlannedStands(
  body: IAutoMovieMotionHumanBody,
  still: IHumanArmPlannedStill,
): (before: IAutoMovieMotionHumanActionPlan["posture"]) => boolean {
  const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
    start: still.time - STEP,
    ready: still.time,
    relax: still.time,
    end: still.time + STEP,
  };
  // A plan only reads its carries: the one list written is a group's own
  // (`humanArmCarryCarried`), which no still check is given.
  const carries: IAutoMovieMotionHumanArmPlanned.IPlanned[] = still.carries.map(
    (
      c: IAutoMovieMotionHumanArmPlanned.IPlanned,
    ): IAutoMovieMotionHumanArmPlanned.IPlanned => ({ ...c, span }),
  );
  return (before: IAutoMovieMotionHumanActionPlan["posture"]): boolean => {
    try {
      humanArmPlannedPlanned(
        body,
        span,
        carries,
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
  };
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
 * the trajectory's still problem, refusing as the trajectory would there, and no
 * trajectory is laid (`stands`).
 * Parameter decision: A choice decided above this plan for its families.
 * Parameter refusal: Where the group whose solve refused is named; absent, none
 * is named.
 * Returns: Each arm's trajectory.
 * When no trajectory meets the constraints
 * (`HumanArmTrajectory.solve`).
 */
export function humanArmPlannedPlanned(
  body: IAutoMovieMotionHumanBody,
  span: IAutoMovieMotionHumanArmPlanned.ISpan,
  carries: readonly IAutoMovieMotionHumanArmPlanned.IPlanned[],
  before: IAutoMovieMotionHumanActionPlan["posture"],
  plan?: Pick<
    IAutoMovieMotionHumanArmPlanned.ITogether,
    "warm" | "last" | "refuse" | "stretches" | "tempo" | "ordinal"
  >,
  inheritedPace?: (t: number) => number,
  still?: boolean,
  decision?: IHumanArmPlannedDecision,
  refusal?: IHumanArmPlannedRefusal,
): readonly IAutoMovieMotionHumanArmTrajectory.Played[] {
  const certificateOnly: boolean = decision?.certificateOnly === true;
  const projection: IAutoMovieMotionHumanPosture.Projection = body.projection;
  const prepared: Parameters<typeof motionHumanArmPlannedReads>[1] = {
    resolve: prepareResolveHumanPosture(body),
    fits: carries.map(({ side }) =>
      prepareFitHumanLimb(body, side === "left" ? "leftArm" : "rightArm"),
    ),
  };
  const written: IHumanArmPlannedReads = motionHumanArmPlannedReads({
    body,
    span,
    arms: carries.map(
      (carry: IAutoMovieMotionHumanArmPlanned.IPlanned): IHumanArmPlannedReadsArm => ({
        carry,
        place: -1,
      }),
    ),
    before,
    projection,
  }, prepared);
  // The readings and the problem at a choice of the goals' families'
  // values, the law's own goals where none is given.
  function readAt(choice?: readonly (readonly number[])[]): IChosen {
    const choices: readonly (IAutoMovieHumanLimbGoal.Choice | undefined)[] =
      choice === undefined
        ? []
        : members.map(({ place }, a) => {
            const family = armFamilies[a];
            if (family === undefined || !("owner" in family) || place < 0)
              return undefined;
            const values: readonly number[] = choice[place]!;
            return "prepare" in family
              ? { owner: family.owner, values, write: family.prepare(values) }
              : { owner: family.owner, values };
          });
    const reads: IHumanArmPlannedReads =
      choice === undefined
        ? written
        : motionHumanArmPlannedReads({
            body,
            span,
            arms: members.map((member, a) => ({
              ...member,
              ...(choices[a] === undefined ? {} : { choice: choices[a] }),
            })),
            before,
            projection,
            choice: { families, values: choice },
            known: written.read,
          }, prepared);
    return {
      choices,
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
        least: HUMAN_ARM_PLANNED_LEAST,
        spacing: HUMAN_ARM_PLANNED_SPACING,
      }),
    };
  }
  // The trajectory an animation system lays (`AutoMovieMotionHumanArmTrajectory`)
  // on a reading, kept when the model's own reading admits it; otherwise
  // the optimiser's seed.
  function lay(
    chosen: IChosen,
  ): ReturnType<typeof prepareHumanArmTrajectoryTrajectory> {
    return prepareHumanArmTrajectoryTrajectory(
      {
        body,
        span,
        tempo: plan?.tempo,
        arms: carries,
        at: chosen.reads.at,
        aimed: chosen.reads.aimed,
        problem: chosen.readers.problem,
      },
      inheritedPace,
      prepared.fits,
      certificateOnly,
    );
  }
  // A still check (`stands`) solves the hold's one instant as the trajectory's
  // own still problem (`HumanArmSeed.held`), on the trajectory's own bases and
  // sites, from each arm's own fit there, and lays no trajectory; it refuses
  // as the trajectory would there.
  const instants: readonly number[] = [span.start, span.ready, span.end];
  // The still problem is read of this body and these carries' sides, which
  // are the sides the context is prepared for, so the prepared setups, bounds
  // and tangle model serve every problem it is given.
  const contextOf:
    | ((
        problem: IHumanArmTrajectoryContextProblem,
        previous?: HumanArmTrajectoryModel.IContext,
      ) => HumanArmTrajectoryModel.IContext)
    | undefined =
    still === true
      ? prepareHumanArmTrajectoryContext(
          body,
          carries.map(
            (c: IAutoMovieMotionHumanArmPlanned.IPlanned): AutoMovieHumanSide =>
              c.side,
          ),
        )
      : undefined;
  function stands(chosen: IChosen): void {
    const read: HumanArmTrajectory.IProblem = chosen.readers.problem(instants);
    const context: HumanArmTrajectoryModel.IContext = contextOf!(read);
    HumanArmSeed.prepareHeld(
      read,
      context,
    )(
      carries.map(
        (
          c: IAutoMovieMotionHumanArmPlanned.IPlanned,
          a: number,
        ): number[][] => {
          const setup: (typeof context.setups)[number] = context.setups[a]!;
          const encode: ReturnType<typeof prepareEncodeHumanArm> =
            prepareEncodeHumanArm(setup);
          return [
            encode(c.rest),
            encode(chosen.reads.fitted(a)(span.ready)),
            encode(c.rest),
          ];
        },
      ),
    );
  }
  // The goals' families at the hold's first instant, by key: the planner,
  // not the law, chooses within them by its own admission, the still check
  // or the laid trajectory (`motionHumanArmPlannedChoice`), and tells each
  // family its choice.
  const families: IAutoMovieHumanLimbGoal.IFamily[] = [];
  const armFamilies: (IAutoMovieHumanLimbGoal.IFamily | undefined)[] = [];
  const members: IHumanArmPlannedReadsArm[] = [];
  for (const [a, carry] of carries.entries()) {
    const family: IAutoMovieHumanLimbGoal.IFamily | undefined = written.aimed(
      a,
    )(span.ready).family;
    // Each arm holds the place of its family among them, where it is chosen.
    let place: number =
      family === undefined ? -1 : placeHumanArmFamily(families, family);
    if (family !== undefined && place < 0) place = families.push(family) - 1;
    armFamilies.push(family);
    members.push({ carry, place });
  }
  let chosen: IChosen;
  let laid: ReturnType<typeof prepareHumanArmTrajectoryTrajectory>;
  // A choice decided above this plan for every one of its families is read,
  // not searched: each family's values there, resolved by its key once.
  const decided: (readonly number[] | undefined)[] =
    decision === undefined
      ? []
      : families.map(
          (
            family: IAutoMovieHumanLimbGoal.IFamily,
          ): readonly number[] | undefined =>
            decision.values[placeHumanArmFamily(decision.families, family)],
        );
  const fixed: readonly (readonly number[])[] | undefined =
    decision !== undefined &&
    families.length > 0 &&
    decided.every(
      (values: readonly number[] | undefined): boolean => values !== undefined,
    )
      ? (decided as readonly (readonly number[])[])
      : undefined;
  if (families.length === 0) {
    chosen = readAt();
    if (still === true) {
      stands(chosen);
      return [];
    }
    laid = lay(chosen);
  } else {
    function trial(choice: readonly (readonly number[])[]): ITrial {
      const reading: IChosen = readAt(choice);
      try {
        if (still === true) {
          stands(reading);
          return { chosen: reading, laid: undefined };
        }
        return { chosen: reading, laid: lay(reading) };
      } catch (error: unknown) {
        if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
        return { chosen: reading, laid: undefined, refused: error };
      }
    }
    // The trajectory is admitted where it is laid admitted, or where its
    // reading misses no term but its speed past the model's tolerance
    // (`IEvaluation.placement`) and the planner's own retime along its path
    // (TOPP-RA, `HumanArmTrajectoryRetime.timing`) gives it that pace within
    // its span, as the solve retimes such a trajectory in place
    // (`planHumanArmTrajectory`). A speed the span cannot give is the
    // choice's to find elsewhere, not a replan's to stretch.
    function admitted(tried: ITrial): boolean {
      if (still === true) return tried.refused === undefined;
      const laid: ReturnType<typeof prepareHumanArmTrajectoryTrajectory> =
        tried.laid;
      if (laid === undefined) return false;
      if (laid.admitted || certificateOnly) return laid.admitted;
      if (
        (laid.read.evaluation?.placement.value ?? Infinity) >
        HUMAN_ARM_TRAJECTORY_TOLERANCE
      )
        return false;
      const context: (typeof laid.read)["context"] = laid.read.context;
      const timing: HumanArmTrajectoryRetime.ITiming =
        HumanArmTrajectoryRetime.prepareTiming(context)(laid.read.x);
      return (
        timing.status === "ok" &&
        timing.timed.times[timing.timed.times.length - 1]! <=
          context.times[context.n - 1]! - context.times[0]!
      );
    }
    // Every family at its preferred values where the plan admits them: the
    // plan's own admission there is its solve, which a laid trajectory only
    // screens for. Where the laid trajectory misses but the solve admits the
    // preferred values, the search would read every other value on lays the
    // solve would have refined, then fall back to the preferred values and
    // solve them; so the solve is tried there first, and the search runs
    // only where it refuses.
    let taken: ITrial;
    if (fixed === undefined) {
      const first: number[][] = humanArmPlannedChoicePreferred(families);
      if (still !== true)
        for (const [place, family] of families.entries())
          if ("choose" in family) family.choose(first[place]!);
      const preferred: ITrial = trial(first);
      const preferredAdmitted: boolean = admitted(preferred);
      if (
        still !== true &&
        !certificateOnly &&
        preferred.refused === undefined &&
        !preferredAdmitted
      ) {
        // A refused attempt leaves the record of the refusing group as it
        // was: the plan's refusal is the final solve's.
        const attempt: IHumanArmPlannedRefusal = {};
        try {
          return solve(preferred.chosen, preferred.laid, attempt, true);
        } catch (error: unknown) {
          if (!(error instanceof AutoMovieMotionHumanRefusal)) {
            if (attempt.group !== undefined) plan?.refuse?.(attempt.group, error);
            if (refusal !== undefined) Object.assign(refusal, attempt);
            throw error;
          }
        }
      }
      const choice: IHumanArmPlannedChoice<ITrial> = motionHumanArmPlannedChoice(
        families,
        (values: readonly (readonly number[])[]): ITrial | undefined => {
          const tried: ITrial = trial(values);
          return admitted(tried) ? tried : undefined;
        },
        { admitted: preferredAdmitted ? preferred : undefined },
      );
      for (const [place, family] of families.entries())
        if ("choose" in family) family.choose(choice.values[place]!);
      taken = choice.trial ?? preferred;
    } else {
      for (const [place, family] of families.entries())
        if ("choose" in family) family.choose(fixed[place]!);
      taken = trial(fixed);
    }
    if (taken.refused !== undefined) throw taken.refused;
    // A trial of a choice decided above admits this trajectory by the same
    // admission its own search reads, or refuses it, with no solve.
    if (
      !certificateOnly &&
      fixed !== undefined &&
      decision!.trial &&
      !admitted(taken)
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: families
          .map(({ key }: IAutoMovieHumanLimbGoal.IFamily): string => key)
          .join(","),
        value: "decided",
        feasible: { kind: "alternatives", values: [] },
        reason:
          "the trajectory laid at the plan's choice of its goals is not admitted",
        fix: "choose the plan's goals elsewhere in their families",
      });
    if (still === true) return [];
    chosen = taken.chosen;
    laid = taken.laid;
  }
  const played: readonly IAutoMovieMotionHumanArmTrajectory.Played[] =
    solve(chosen, laid, refusal);
  decision?.transport?.remember?.(played);
  return played;

  /*
   * The plan solved on a reading and its laid trajectory, naming the group in a
   * record where the solve refuses.
   */
  function solve(
    chosen: IChosen,
    laid: ReturnType<typeof prepareHumanArmTrajectoryTrajectory>,
    record: IHumanArmPlannedRefusal | undefined,
    tentative: boolean = false,
  ): readonly IAutoMovieMotionHumanArmTrajectory.Played[] {
    const { without, read, aimed, fitted, instants }: IHumanArmPlannedReads =
      chosen.reads;
    const { waypoints, problem }: IHumanArmPlannedProblemReaders =
      chosen.readers;
    const played = motionHumanArmPlannedSolve(
      {
        body,
        span,
        carries,
        plan,
        laid,
        fitted,
        aimed,
        without,
        read,
        instants,
        waypoints,
        problem,
        refusal: (): IHumanArmPlannedRefusal | undefined => record,
        planned: humanArmPlannedPlanned,
      },
      tentative,
      certificateOnly,
    );
    return played.map((read, a) => {
      const choice = chosen.choices[a];
      return choice === undefined
        ? read
        : Object.assign(
            (t: number): IAutoMovieMotionHumanArmTrajectory.IPlayed => read(t),
            { choice },
          );
    });
  }
}

/*
 * The spacing of the trajectory's waypoints, seconds at most: the frame grid
 * (`HUMAN_ARM_TRAJECTORY_STEP`).
 */
const STEP: number = HUMAN_ARM_PLANNED_STEP;

/*
 * A plan's readings and problem at one choice of its goals' families.
 */
interface IChosen {
  /** The candidate each arm will retain if this trial is taken. */
  choices: readonly (IAutoMovieHumanLimbGoal.Choice | undefined)[];

  /*
   * The readings.
   */
  reads: IHumanArmPlannedReads;

  /*
   * The problem's readers on them.
   */
  readers: IHumanArmPlannedProblemReaders;
}

/*
 * A choice's readings and the trajectory laid on them, or the refusal laying it
 * gave.
 */
interface ITrial {
  /*
   * The readings.
   */
  chosen: IChosen;

  /*
   * The trajectory, none where none was laid.
   */
  laid: ReturnType<typeof prepareHumanArmTrajectoryTrajectory>;

  /*
   * The refusal laying the trajectory gave, if any.
   */
  refused?: AutoMovieMotionHumanRefusal;
}
