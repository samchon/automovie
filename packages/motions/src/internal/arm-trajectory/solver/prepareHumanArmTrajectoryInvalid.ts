import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

import { preparePlaceHumanArm } from "../../arm-placement/preparePlaceHumanArm";
import {
  preparePlacedHumanArmColliders,
  type IPlacedHumanArmColliders,
} from "../../arm-shape/HumanArmShapes";
import { HUMAN_ARM_TRAJECTORY_SKIN } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_SKIN";
import {
  HUMAN_ARM_TRAJECTORY_TOLERANCE,
} from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { ISite as IHumanArmTrajectoryModelSite } from "../human-arm-trajectory-model/ISite";
import { prepareCrossing } from "../human-arm-trajectory-overlap/prepareCrossing";
import { prepareEmbedded } from "../human-arm-trajectory-overlap/prepareEmbedded";
import { prepareDeepest as humanArmTrajectoryPairsPrepareDeepest } from "../human-arm-trajectory-pairs/prepareDeepest";
import { prepareLocated as humanArmTrajectoryPairsPrepareLocated } from "../human-arm-trajectory-pairs/prepareLocated";
import type { IHumanArmExcess } from "./IHumanArmExcess";
import type { IHumanArmViolation } from "./IHumanArmViolation";
import { describeHumanArmTaskPoint } from "./describeHumanArmTaskPoint";
import { nameEmbeddedArmPair } from "./nameEmbeddedArmPair";
import {
  prepareHumanArmCoordinateExcess,
} from "./prepareHumanArmCoordinateExcess";
import {
  prepareHumanArmTrajectoryLimits,
} from "./prepareHumanArmTrajectoryLimits";
import { prepareNameArmTrajectoryPair } from "./prepareNameArmTrajectoryPair";

/**
 * How far the arms' configuration at a waypoint passes the tangle audit's
 * clearance (with the skin `evaluate` refuses past) or a joint's range: the
 * configuration is valid where this is within `TOLERANCE`. One reading serves
 * the path planner's validity and the trajectory's refusal.
 * Parameter c: The context.
 * Returns: The preparation of a waypoint's reading, at the waypoint whose base
 * and allowances it is read against; whether a conservative interval bound
 * already proves the arm's forward surface probes clear, only that reading then
 * spared (reverse corners, crossings and joint ranges are always read at this
 * waypoint), false when absent. The hold also reads the site's limits and skin
 * distance. The approach keeps its contact allowances. Each reader gives the
 * largest excess, millimetres or coordinate units, and what it is, at each
 * arm's coordinates and the receiver of every
 * bound the pair readings settle a probe or a corner by (`IHumanArmExcess`), the
 * margin a reading leaves for conservative advancement (`prepareHumanArmMotionDisplacement`).
 * The reader can also collect the chains of a valid configuration.
 */
export function prepareHumanArmTrajectoryInvalid(
  c: IHumanArmTrajectoryModelContext,
): (k: number, forwardCertified?: boolean) => IWaypoint {
  const coordinates: readonly ReturnType<
    typeof prepareHumanArmCoordinateExcess
  >[] = c.setups.map(
    (
      _: IAutoMovieMotionHumanArmGeometry.ISetup,
      a: number,
    ): ReturnType<typeof prepareHumanArmCoordinateExcess> =>
      prepareHumanArmCoordinateExcess(c, a),
  );
  const placing: readonly ReturnType<typeof preparePlaceHumanArm>[] =
    c.setups.map(
      (
        setup: IAutoMovieMotionHumanArmGeometry.ISetup,
      ): ReturnType<typeof preparePlaceHumanArm> =>
        preparePlaceHumanArm(setup),
    );
  const namePair: ReturnType<typeof prepareNameArmTrajectoryPair> =
    prepareNameArmTrajectoryPair(c);
  const locate = c.setups.map((_, a: number) =>
    humanArmTrajectoryPairsPrepareLocated(c, a, "frame"),
  );
  const deepestAt = c.setups.map((_, a: number) =>
    humanArmTrajectoryPairsPrepareDeepest(c, a, 0),
  );
  const embeddedAt = c.setups.map((_, a: number) => prepareEmbedded(c, a, 0));
  const crossingAt =
    c.setups.length === 2 ? prepareCrossing(c, 0) : undefined;
  return (
    k: number,
    forwardCertified: boolean = false,
  ): IWaypoint => {
    // Each arm's task points here, where they are read.
    const held: readonly (ITask | undefined)[] = c.sites.map(
      (
        sites: readonly (IHumanArmTrajectoryModelSite | undefined)[],
        a: number,
      ): ITask | undefined => {
        const site: IHumanArmTrajectoryModelSite | undefined = sites[k];
        return site !== undefined &&
          (site.limits !== undefined || site.skinDistance !== undefined)
          ? {
              site,
              limits: prepareHumanArmTrajectoryLimits(site, c.frames[a]![k]!),
              locate: locate[a]!(k, site),
            }
          : undefined;
      },
    );
    // Each arm placed in this waypoint's frame, and what its pairs, its
    // embedded corners and the arms' crossings are read by.
    const placeAt: readonly ReturnType<
      ReturnType<typeof preparePlaceHumanArm>
    >[] = placing.map(
      (
        place: ReturnType<typeof preparePlaceHumanArm>,
        a: number,
      ): ReturnType<ReturnType<typeof preparePlaceHumanArm>> =>
        place(c.frames[a]![k]!),
    );
    const placeColliders = c.frames.map((frames) =>
      preparePlacedHumanArmColliders(frames[k]!),
    );
    const deepest = forwardCertified ? undefined : deepestAt.map((at) => at(k));
    const embedded = embeddedAt.map((at) => at(k));
    const crossing = crossingAt?.(k);
    function read(
      q: readonly (readonly number[])[],
      excess: IHumanArmExcess | undefined,
      tasks: boolean,
      collectChains: boolean | undefined,
    ): IValidityReading {
      const placed: IAutoMovieMotionHumanArmGeometry.IPlaced[] = q.map(
        (
          v: readonly number[],
          a: number,
        ): IAutoMovieMotionHumanArmGeometry.IPlaced => placeAt[a]!(v),
      );
      const colliders: IPlacedHumanArmColliders[] = [];
      let worst: IValidityReading = { value: -Infinity, what: "" };
      for (let a: number = 0; a < q.length; ++a) {
        const task: ITask | undefined = tasks ? held[a] : undefined;
        if (task !== undefined)
          for (const limit of task.limits(
            task.locate(
              (arm: number): IAutoMovieMotionHumanArmGeometry.IPlaced =>
                placed[arm]!,
            ),
            placed[a]!,
          ))
            worst = worse(
              worst,
              limit.distance - limit.allowance,
              () =>
                describeHumanArmTaskPoint(limit, c.times[k]!),
            );
        const shapes: IPlacedHumanArmColliders = placeColliders[a]!(placed[a]!);
        colliders.push(shapes);
        if (deepest !== undefined)
          // Only a pair its bounds cannot show clear is read exactly: a
          // validity reads past the bound alone (`HumanArmTrajectoryPairs.CUT`).
          for (const pair of deepest[a]!(placed[a]!, undefined, excess, shapes))
            worst = worse(
              worst,
              pair.short - HUMAN_ARM_TRAJECTORY_SKIN,
              () =>
                `${namePair(a, k, pair.probe, pair.shape)} ${pair.short.toFixed(1)} mm deep`,
            );
        for (const pair of embedded[a]!(placed[a]!, excess, shapes))
          worst = worse(
            worst,
            pair.short - HUMAN_ARM_TRAJECTORY_SKIN,
            () =>
              nameEmbeddedArmPair(c, a, k, pair),
          );
        for (const term of coordinates[a]!(q[a]!))
          worst = worse(worst, term.value, () => term.what);
      }
      if (q.length === 2)
        for (const pair of crossing!(placed[0]!, placed[1]!, excess, colliders))
          worst = worse(
            worst,
            pair.short - HUMAN_ARM_TRAJECTORY_SKIN,
            () =>
              `probe ${pair.probe} of the ${pair.a === 0 ? "first" : "second"} arm ${pair.short.toFixed(1)} mm inside the other's ${pair.bone}`,
          );
      if (collectChains && worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE)
        worst.chains = placed.map(
          ({ shoulder, elbow, wrist, upper, lower, hand }): IChain => ({
            shoulder,
            elbow,
            wrist,
            upper,
            lower,
            hand,
          }),
        );
      return worst;
    }
    return {
      approach: (q, excess, collectChains) =>
        read(q, excess, false, collectChains),
      hold: (q, excess, collectChains) => read(q, excess, true, collectChains),
    };
  };
}

interface IWaypoint {
  approach: IValidity;
  hold: IValidity;
}

type IValidity = (
  q: readonly (readonly number[])[],
  excess?: IHumanArmExcess,
  collectChains?: boolean,
) => IValidityReading;

interface IValidityReading extends IHumanArmViolation {
  chains?: readonly IChain[];
}

type IChain = Omit<IAutoMovieMotionHumanArmGeometry.IPlaced, "probes">;

/**
 * An arm's task points at a hold waypoint.
 */
interface ITask {
  /**
   * The site that names them.
   */
  site: IHumanArmTrajectoryModelSite;

  /**
   * Their readings.
   */
  limits: ReturnType<typeof prepareHumanArmTrajectoryLimits>;

  /**
   * The site as the arms placed put it.
   */
  locate: ReturnType<ReturnType<typeof humanArmTrajectoryPairsPrepareLocated>>;
}

/**
 * The larger of a violation and a term, the violation where they are equal.
 */
function worse(
  worst: IHumanArmViolation,
  value: number,
  what: () => string,
): IHumanArmViolation {
  return value > worst.value ? { value, what: what() } : worst;
}
