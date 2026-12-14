import type {
  IAutoMovieMotionProp,
  IAutoMovieResult,
} from "@automovie/interface";

import { bindEntityRootMotion } from "../../nonhuman-transport/bindEntityRootMotion";
import { holdEntityPlan } from "../../nonhuman-transport/holdEntityPlan";
import type { ArcheryFlightRefusalCause } from "./ArcheryFlightRefusalCause";
import type { IArcheryFlightPlan } from "./IArcheryFlightPlan";
import type { IArcheryFlightPrepareProps } from "./IArcheryFlightPrepareProps";
import { prepareArcheryFlightTrajectory } from "./prepareArcheryFlightTrajectory";

/**
 * Bind a closed-form ballistic arrow flight and target-hit impact to a staged
 * arrow entity plan.
 */
export function prepareArcheryFlightPlan<Link extends string>(
  props: IArcheryFlightPrepareProps<Link>,
): IAutoMovieResult<
  IArcheryFlightPlan<Link> | null,
  IAutoMovieMotionProp.IError<ArcheryFlightRefusalCause>
> {
  const { entity, motion }: IArcheryFlightPrepareProps<Link> = props;
  const prepared: ReturnType<typeof prepareArcheryFlightTrajectory> =
    prepareArcheryFlightTrajectory(motion);
  if (!prepared.success) {
    const held = holdEntityPlan(
      entity,
      {
        position: { ...motion.origin },
        rotation: motion.roll ?? { x: 0, y: 0, z: 0, w: 1 },
      },
      motion.start,
    );
    return {
      success: false,
      value: { ...held, hit: null },
      errors: prepared.errors.map((error) => ({
        ...error,
        performer: entity.id,
        location: { subject: entity.id, ...error.location },
      })),
    };
  }
  const trajectory = prepared.value!;
  const bound = bindEntityRootMotion(entity, {
    start: trajectory.start,
    end: trajectory.end,
    at: trajectory.at,
    instants: trajectory.instants,
  });
  return {
    success: true,
    value: {
      ...bound.value,
      hit: trajectory.hit,
    },
  };
}
