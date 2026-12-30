import type {
  IAutoMovieCoordinateReference,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import type { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import { lessAdded } from "../frame-adding/lessAdded";
import { rateAlong } from "../joint-keeping/rateAlong";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { lengthOfWay } from "../way-playing/lengthOfWay";
import type { IApproachPlan } from "./IApproachPlan";
import type { IArrival } from "./IArrival";
import type { IPosedTarget } from "./IPosedTarget";
import { indexArrivals } from "./indexArrivals";
import { listArrivals } from "./listArrivals";
import { preparePeakShapes } from "./preparePeakShapes";
import { speedAsked } from "./speedAsked";

/**
 * Name the begins and the shares that decided how a stated speed is reached and that nobody
 * stated.
 *
 * Freedoms with one number stand in one entry. A freedom that does not move, or that arrives
 * against its way or faster than one movement can, has no share of it and is not named with one.
 *
 * @param movement The movement with the ways to the targets.
 */
export function assumeApproaches(
  timed: ITimed,
  movement: Pick<IMovement, "pieces" | "added">,
  targets: readonly IPosedTarget[],
  plans: readonly IApproachPlan[],
): IAutoMovieStagingResult<readonly AutoMovieKinematicsStagingReporting.IAssumed[]> {
  const { passes, staging } = timed;
  const shapeOf = preparePeakShapes(passes);
  const assumed: AutoMovieKinematicsStagingReporting.IAssumed[] = [];
  let lookup: ReturnType<typeof indexArrivals> | undefined;
  for (const [index, { second, statements, knot }] of targets.entries()) {
    if (
      statements.every((statement) => speedAsked(timed, statement, second) === null)
    )
      continue;
    const slots = (lookup ??= indexArrivals(plans))(index);
    const arrivals: IAutoMovieStagingResult<readonly IArrival[]> = listArrivals(
      timed,
      movement,
      targets,
      plans,
      index,
      slots,
    );
    if (!arrivals.success) return arrivals;
    const led: IAutoMovieResolvedPose = lessAdded(
      movement.added,
      knot.pose,
      second,
    );
    const groups: Map<string, { readonly type: "start" | "share"; readonly statement: number; readonly taken: number; readonly of: IArrival[] }> =
      new Map();
    const add = (
      type: "start" | "share",
      statement: number,
      taken: number,
      one: IArrival,
    ): void => {
      const key: string = `${type}/${statement}/${taken}`;
      const group = groups.get(key) ?? { type, statement, taken, of: [] };
      groups.set(key, group);
      group.of.push(one);
    };
    for (const [position, one] of arrivals.value.entries()) {
      // A row of keys states its begin and its share itself.
      if (one.paced !== null) continue;
      const { plan, place } = slots[position]!;
      const { statement, time, isBeginStated } = plans[plan]!.meets[place]!;
      const rate: number = rateAlong(led, one);
      const way: number = lengthOfWay(one);
      if (way === 0 || rate < 0) continue;
      if (!isBeginStated) add("start", statement, time.begin, one);
      if (time.share !== null) continue;
      const step: IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> = shapeOf(time.peak)(
        { type: "product", product: (rate * one.seconds) / way },
      );
      if (!step.success) continue;
      add("share", statement, step.value.share, one);
    }
    for (const { type, statement, taken, of } of groups.values())
      assumed.push({
        statement,
        what: {
          type,
          coordinates: of.flatMap(({ body, freedom }) => (freedom === "root" ? [] : [nameOf(timed, body, freedom)])),
          roots: of.flatMap(({ body, freedom }) => (freedom === "root" ? [staging.bodies[body]!.id] : [])),
          taken,
        },
      });
  }
  return { success: true, value: assumed };
}

function nameOf(
  { staging }: ITimed,
  body: number,
  coordinate: number,
): IAutoMovieCoordinateReference {
  const { id, rig } = staging.bodies[body]!;
  const { of, axis } = rig.coordinates[coordinate]!;
  return { body: id, of, ...(axis === null ? {} : { axis }) };
}
