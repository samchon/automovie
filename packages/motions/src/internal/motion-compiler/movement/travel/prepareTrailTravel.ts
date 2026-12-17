import { AutoMovieCoreMotionChain } from "@automovie/core";
import type {
  IAutoMovieMotionTravelTrail,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IMovementRoot } from "../IMovementRoot";
import type { MovementResult } from "../MovementResult";
import { locateMovementFindings } from "../locateMovementFindings";
import { refuseMovement } from "../refuseMovement";
import type { IMovementTravel } from "./IMovementTravel";
import type { IMovementRig } from "./prepareMovementRig";

/**
 * Lay segments one after another on the path the root runs on.
 *
 * Every segment holds its leading and trailing point on the path, as a train's
 * bogies do (`AutoMovieCoreMotionChain.alongCurve`).
 *
 * @param travel The segments.
 * @param path Where the movement declares them.
 * @param rig The moved entity's joints.
 * @param root The root's motion, which carries the path.
 * @returns One part for each segment, or a finding for a course without a path
 *   or a chain the path cannot hold.
 */
export function prepareTrailTravel(
  travel: IAutoMovieMotionTravelTrail,
  path: string,
  rig: IMovementRig,
  root: IMovementRoot,
): MovementResult<IMovementTravel> {
  if (root.track === undefined)
    return refuseMovement(
      {
        kind: "topology",
        path,
        value: travel,
        expected: "a course that runs on a path",
        reason: "The segments follow a path, and the root runs on none.",
        fix: "Give the entity a path course.",
        location: rig.location,
      },
      null,
    );
  const laid: ReturnType<typeof AutoMovieCoreMotionChain.alongCurve> =
    locateMovementFindings(
      AutoMovieCoreMotionChain.alongCurve({
        links: travel.links.map(({ id, length, gap }) => ({
          link: id,
          length,
          ...(gap === undefined ? {} : { gap }),
        })),
        ...root.track,
      }),
      path,
      rig.location,
    );
  if (!laid.success) return laid;
  const { at } = laid.value;
  return {
    ...laid,
    value: {
      parts: travel.links.map(
        (_link, i) =>
          (t: number): IAutoMovieRigidTransform =>
            at(t)[i]!,
      ),
    },
  };
}
