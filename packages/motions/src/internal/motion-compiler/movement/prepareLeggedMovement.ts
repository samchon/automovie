import type {
  IAutoMovieErrorLocation,
  IAutoMovieMotionLegged,
  IAutoMovieMotionMoved,
  IAutoMovieMotionMovementLegged,
} from "@automovie/interface";

import { bindLeggedSupport } from "../transport/bindLeggedSupport";
import type { ILeggedSupportGeneration } from "../transport/ILeggedSupportGeneration";
import type { ILeggedTimingGeneration } from "../transport/ILeggedTimingGeneration";
import { prepareLeggedTransportBinding } from "../transport/prepareLeggedTransportBinding";
import type { MovementError } from "./MovementError";
import type { MovementResult } from "./MovementResult";
import { refuseMovement } from "./refuseMovement";

/**
 * Move a legged entity along its planned trajectory.
 *
 * The movement runs the same footfall plan and fit the compiled `leggedTiming`
 * and `leggedMove` laws run: the gait table read at the body over the
 * trajectory, then the entity's body stood on its planted feet over the
 * ground. Without an entity the footfalls alone are planned, and nothing is
 * shown.
 *
 * @param movement The gait, the body, its trajectory and, to show it, the entity.
 * @returns The moved entity, or the findings with whatever still plays.
 */
export function prepareLeggedMovement(
  movement: IAutoMovieMotionMovementLegged,
): MovementResult<IAutoMovieMotionMoved> {
  const location: IAutoMovieErrorLocation =
    movement.entity === undefined ? {} : { subject: movement.entity.id };
  const unserved: MovementError[] = UNSERVED.flatMap(
    ([field, what]: readonly [keyof IAutoMovieMotionMovementLegged, string]): readonly MovementError[] =>
      movement[field] === undefined
        ? []
        : refuseMovement(
            {
              kind: "type",
              path: `$input.${field}`,
              value: movement[field],
              expected: "a legged movement the compiler has a service for",
              reason: `The compiler has no service for ${what} yet.`,
              fix: `Omit ${field}.`,
              location,
            },
            null,
          ).errors,
  );
  const { trajectory } = movement;
  if ("leader" in trajectory)
    unserved.push(
      ...refuseMovement(
        {
          kind: "type",
          path: "$input.trajectory",
          value: trajectory,
          expected: "a planned trajectory",
          reason: "The compiler has no service for a place beside a leader yet.",
          fix: "Give the trajectory the entity follows.",
          location,
        },
        null,
      ).errors,
    );
  if (unserved.length !== 0)
    return { success: false, value: null, errors: unserved };
  const {
    type: _type,
    entity,
    neck,
    tail,
    lean,
    ground,
    lameness: _lameness,
    figures: _figures,
    attention: _attention,
    breath: _breath,
    footing: _footing,
    pull: _pull,
    twitches: _twitches,
    ...timing
  }: IAutoMovieMotionMovementLegged = movement;
  const clock: ILeggedTimingGeneration = prepareLeggedTransportBinding({
    type: "leggedTiming",
    name: "movement",
    generation: 0,
    value: { ...timing, trajectory } as IAutoMovieMotionLegged.IProps<string, string, string>,
  });
  if (entity === undefined) {
    const planned: IAutoMovieMotionLegged.IPlanResult = clock.reader.footfalls();
    return planned.success
      ? { success: true, value: { bodies: [] } }
      : { success: false, value: null, errors: planned.errors };
  }
  const moved: ILeggedSupportGeneration = bindLeggedSupport(clock, {
    type: "leggedSupport",
    name: "movement",
    generation: 0,
    value: {
      entity,
      ...(neck === undefined ? {} : { neck }),
      ...(tail === undefined ? {} : { tail }),
      ...(lean === undefined ? {} : { lean }),
      ...(ground === undefined ? {} : { ground }),
    },
  });
  if (!moved.result.success)
    return { success: false, value: null, errors: moved.result.errors };
  return {
    success: true,
    value: { bodies: [moved.result.value.plan] },
    ...(moved.result.warnings === undefined ? {} : { warnings: moved.result.warnings }),
  };
}

/** The fields of a legged movement no service plays yet, and what each is. */
const UNSERVED: readonly (readonly [keyof IAutoMovieMotionMovementLegged, string])[] = [
  ["lameness", "a lame gait"],
  ["figures", "gait figures"],
  ["attention", "a legged entity's attention"],
  ["breath", "a legged entity's breathing"],
  ["footing", "yielding ground, poles or extra swing height"],
  ["pull", "a drawn load"],
  ["twitches", "skin twitches"],
];
