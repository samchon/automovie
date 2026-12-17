import {
  AutoMovieCoreMotionConveyor,
  AutoMovieCoreMotionCycle,
} from "@automovie/core";
import type {
  IAutoMovieMotionConveyor,
  IAutoMovieMotionTravelBand,
} from "@automovie/interface";

import type { MovementResult } from "../MovementResult";
import { locateMovementFindings } from "../locateMovementFindings";
import { refuseMovement } from "../refuseMovement";
import type { IMovementTravel } from "./IMovementTravel";
import { prepareMovementReach } from "./prepareMovementReach";
import type { IMovementRig } from "./prepareMovementRig";

/**
 * Run a closed loop of treads at one speed.
 *
 * `AutoMovieCoreMotionConveyor` admits the loop. Escalator practice (EN 115-1)
 * rates a speed up to each incline, which the declaration gives.
 *
 * @param travel The loop.
 * @param path Where the movement declares it.
 * @param rig The moved entity's joints.
 * @returns The run with its tread cycle, or the finding of the loop, of a speed
 *   or incline past its rating, or of a rail named twice.
 */
export function prepareBandTravel(
  travel: IAutoMovieMotionTravelBand,
  path: string,
  rig: IMovementRig,
): MovementResult<IMovementTravel> {
  const { link, incline, pitch, speed, direction, epoch, rails = [], ratings }: IAutoMovieMotionTravelBand =
    travel;
  const joint = rig.joint(link, ["prismatic"], `${path}.link`);
  if (!joint.success) return joint;
  if (ratings !== undefined) {
    const rating: IAutoMovieMotionTravelBand.IRating | undefined = ratings.find(
      (rating): boolean => rating.incline >= incline,
    );
    const steepest: number = ratings[ratings.length - 1]?.incline ?? 0;
    if (rating === undefined || speed > rating.speed)
      return refuseMovement(
        {
          kind: "range",
          path: `${path}.${rating === undefined ? "incline" : "speed"}`,
          value: rating === undefined ? incline : speed,
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: rating?.speed ?? steepest,
            unit: rating === undefined ? "deg" : "m/s",
          },
          expected: "a run within its ratings",
          reason:
            rating === undefined
              ? "The run is steeper than every rating."
              : `The run is faster than its rating at ${incline} degrees.`,
          fix: rating === undefined ? "Flatten the run." : "Slow the run.",
          location: rig.location,
        },
        null,
      );
  }
  const twice: number = rails.findIndex(
    ({ name }, i): boolean => rails.findIndex((rail) => rail.name === name) !== i,
  );
  if (twice !== -1)
    return refuseMovement(
      {
        kind: "topology",
        path: `${path}.rails[${twice}].name`,
        value: rails[twice]!.name,
        expected: "one name for each rail",
        reason: `Two rails are named ${rails[twice]!.name}.`,
        fix: "Name every rail differently.",
        location: rig.location,
      },
      null,
    );
  const at = (t: number): number => direction * speed * (t - epoch);
  const loop: IAutoMovieMotionConveyor.IResult = locateMovementFindings(
    AutoMovieCoreMotionConveyor.prepare({
      path: travel.path,
      travel: at,
      orientation: { type: "level" },
    }),
    path,
    rig.location,
  );
  if (!loop.success) return loop;
  const cycle: ReturnType<typeof AutoMovieCoreMotionCycle.prepareFromTime> =
    locateMovementFindings(
      AutoMovieCoreMotionCycle.prepareFromTime({
        name: "tread",
        start: epoch,
        frequency: speed / pitch,
      }),
      path,
      rig.location,
    );
  if (!cycle.success) return cycle;
  return {
    success: true,
    value: {
      moves: [
        {
          link,
          path,
          start: -Infinity,
          end: Infinity,
          settled: Infinity,
          at,
          reach: prepareMovementReach(at, -Infinity, Infinity),
        },
      ],
      cycles: [cycle.value],
    },
  };
}
