import type {
  IAutoMovieMotionMoved,
  IAutoMovieMotionMovementGroup,
} from "@automovie/interface";

import type { MovementResult } from "../MovementResult";
import type { PrepareMovement } from "../PrepareMovement";
import { refuseMovement } from "../refuseMovement";
import { prepareCoupledGroup } from "./prepareCoupledGroup";
import { prepareDrivenGroup } from "./prepareDrivenGroup";
import { prepareSteeredGroup } from "./prepareSteeredGroup";

/**
 * Move a group by its spacing. Each spacing has its own law; a group of
 * performers on foot is planned by their performance, which reads their
 * places, bodies and attributes (`prepareHumanGroupWays`).
 *
 * @param movement The group.
 * @param prepare The movement service, for a course's carrier.
 * @returns One body per member, or the findings.
 */
export function prepareGroupMovement(
  movement: IAutoMovieMotionMovementGroup,
  prepare: PrepareMovement,
): MovementResult<IAutoMovieMotionMoved> {
  const { spacing } = movement;
  switch (spacing.type) {
    case "steered":
      return prepareSteeredGroup(spacing, prepare);
    case "coupled":
      return prepareCoupledGroup(spacing);
    case "driven":
      return prepareDrivenGroup(spacing);
    case "advancing":
    case "avoiding":
      return refuseMovement(
        {
          kind: "type",
          path: "$input.spacing.type",
          value: spacing.type,
          expected: "a group the movement service plans on its own",
          reason: "A group of performers on foot is planned by their performance, from their places and bodies.",
          fix: "Give each member's travel a station on its frame from AutoMovieMotionHumanGroup.queue or crowd.",
        },
        null,
      );
    case "reforming":
    default:
      return refuseMovement(
        {
          kind: "type",
          path: "$input.spacing.type",
          value: spacing.type,
          expected: "a spacing the compiler has a service for",
          reason: `The compiler has no service for a ${spacing.type} group yet.`,
          fix: "Declare a spacing the compiler serves.",
        },
        null,
      );
  }
}
