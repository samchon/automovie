import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePlaceHumanArm } from "../arm-placement/preparePlaceHumanArm";
import {
  prepareHumanContactFreedomHeld,
} from "../contact-freedom/prepareHumanContactFreedomHeld";
import type { IContext as IHumanArmTrajectoryModelContext } from "./human-arm-trajectory-model/IContext";
import type { ISite as IHumanArmTrajectoryModelSite } from "./human-arm-trajectory-model/ISite";
import { preparePad as humanArmTrajectoryPairsPreparePad } from "./human-arm-trajectory-pairs/preparePad";

/**
 * A hold instant's inverse kinematics by continuation, for a solution whose
 * basin is narrower than any restart can reach (`HumanArmSeedRestarts`): the
 * site moved in small steps from where the arm at rest puts the hand to the
 * goal, its contact point along the straight line and its attitude along the
 * slerp, and each step solved from the step before (homotopy continuation,
 * Allgower and Georg 1990, "Numerical Continuation Methods", chapter 2: a
 * predictor at the last solution, corrected by the local solver at the next
 * parameter). A hat set on a kneeling partner's crown holds such a solution: no
 * solve started 0.02 of a coordinate's range from it reconverged to it
 * (`NEEDLE`), so a step moves the solution by less than that share of the arm's
 * coordinates. A step the local solver does not meet ends the continuation: the
 * path has left the feasible set.
 * Parameter context: The instant's context, the hold's waypoint its middle.
 * Parameter at: The instant's context with every site moved a ratio of the way
 * from its start to its goal.
 * Parameter solve: The local solve of a context from each arm's coordinates.
 * Returns: The reader of each arm's coordinates at the goal, none where a step
 * is not met, at the coordinates the continuation starts from.
 */
export function prepareHumanArmSeedContinuation(
  context: IHumanArmTrajectoryModelContext,
  at: (
    sites: (IHumanArmTrajectoryModelSite | undefined)[],
  ) => IHumanArmTrajectoryModelContext,
  solve: (
    c: IHumanArmTrajectoryModelContext,
  ) => (q: readonly (readonly number[])[]) => ISolved,
): (rest: readonly (readonly number[])[]) => number[][] | undefined {
  // Each arm's goal site with what its start reads of the arm at rest: the
  // arm placed in the hold's frame, the contact point on it and the site's
  // free turns.
  const goals: readonly (IGoal | undefined)[] = context.sites.map(
    (
      sites: readonly (IHumanArmTrajectoryModelSite | undefined)[],
      a: number,
    ): IGoal | undefined => {
      const site: IHumanArmTrajectoryModelSite | undefined = sites[1];
      if (site === undefined) return undefined;
      return {
        site,
        place: preparePlaceHumanArm(context.setups[a]!)(context.frames[a]![1]!),
        pad: humanArmTrajectoryPairsPreparePad(site.contact),
        held: prepareHumanContactFreedomHeld(site.freedom),
      };
    },
  );
  // The steps the farthest arm needs to cross its coordinates' range at
  // `NEEDLE` a step.
  const steps: number = Math.ceil(1 / HUMAN_ARM_SEED_CONTINUATION_NEEDLE);
  return (
    rest: readonly (readonly number[])[],
  ): number[][] | undefined => {
    // Where the arm at rest puts each hand.
    const ways: ((ratio: number) => IHumanArmTrajectoryModelSite | undefined)[] =
      goals.map(
        (
          goal: IGoal | undefined,
          a: number,
        ): ((ratio: number) => IHumanArmTrajectoryModelSite | undefined) => {
          if (goal === undefined) return (): undefined => undefined;
          const placed: ReturnType<IGoal["place"]> = goal.place(rest[a]!);
          return prepareWay(goal.site, goal.held, {
            point: goal.pad(placed),
            rotation: placed.hand,
          });
        },
      );
    let q: number[][] = rest.map((v: readonly number[]): number[] => [...v]);
    for (let s: number = 1; s < steps; ++s) {
      const ratio: number = s / steps;
      const step: ISolved = solve(
        at(
          ways.map(
            (
              way: (ratio: number) => IHumanArmTrajectoryModelSite | undefined,
            ): IHumanArmTrajectoryModelSite | undefined => way(ratio),
          ),
        ),
      )(q);
      if (!step.met) return undefined;
      q = step.x;
    }
    // The intermediate attitude guides the seed toward a permitted turn.
    // Close on the original site so its freedom is measured about the
    // authored rotation, with the original contact and clearance constraints.
    const closed: ISolved = solve(context)(q);
    return closed.met ? closed.x : undefined;
  };
}

/**
 * A site on its way from where the arm at rest puts the hand to its goal.
 */
function prepareWay(
  site: IHumanArmTrajectoryModelSite,
  held: ReturnType<typeof prepareHumanContactFreedomHeld>,
  start: IStart,
): (ratio: number) => IHumanArmTrajectoryModelSite {
  // The attitude slerps to the goal's as turned to the start's twist
  // by the site's free turns (`prepareHumanContactFreedomHeld`): a free turn
  // is no part of the way to go.
  const attitude: IAutoMovieQuaternion | undefined =
    site.rotation === undefined
      ? undefined
      : held(site.rotation, start.rotation);
  const point: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(start.point, site.point);
  const turn: ((ratio: number) => IAutoMovieQuaternion) | undefined =
    attitude === undefined
      ? undefined
      : AutoMovieEngineQuaternion.prepareSlerp(start.rotation, attitude);
  return (ratio: number): IHumanArmTrajectoryModelSite => ({
    ...site,
    point: point(ratio),
    ...(turn === undefined ? {} : { rotation: turn(ratio) }),
  });
}

/**
 * The share of a coordinate's range a needle solution's basin stays within:
 * no solve started 0.02 of the range from the hat-on-crown hold instant's
 * solution (6 trials) reconverged to it.
 */
const HUMAN_ARM_SEED_CONTINUATION_NEEDLE: number = 0.02;

/**
 * A local solve's result.
 */
interface ISolved {
  /**
   * Each arm's coordinates.
   */
  x: number[][];
  /**
   * Whether it meets every term.
   */
  met: boolean;
}

/**
 * An arm's goal site and what its start is read with.
 */
interface IGoal {
  /**
   * The goal site.
   */
  site: IHumanArmTrajectoryModelSite;

  /**
   * The arm placed in the hold's frame, from its coordinates.
   */
  place: ReturnType<ReturnType<typeof preparePlaceHumanArm>>;

  /**
   * The contact point on an arm placed.
   */
  pad: ReturnType<typeof humanArmTrajectoryPairsPreparePad>;

  /**
   * The site's free turns, applied to an attitude from a hand's.
   */
  held: ReturnType<typeof prepareHumanContactFreedomHeld>;
}

/**
 * Where the arm at rest puts a hand.
 */
interface IStart {
  /**
   * The contact point, world metres.
   */
  point: IAutoMovieVector3;
  /**
   * The hand's attitude.
   */
  rotation: IAutoMovieQuaternion;
}
