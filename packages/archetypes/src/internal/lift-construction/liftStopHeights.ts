import { AutoMovieCoreTransform, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieEnvironmentModule,
  IAutoMovieError,
  IAutoMovieResult,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import { createArchetypeError } from "../seeded-parameters/createArchetypeError";
import type { ILiftStop } from "./ILiftStop";
import { LIFT_ALIGNMENT } from "./LIFT_ALIGNMENT";

/**
 * A lift's stops from the lowest up. A referenced sill stands on the shaft's
 * vertical axis and faces the lift's own landings.
 */
export function liftStopHeights(
  { id, frame, anchor }: IAutoMovieEnvironmentModule.IContext,
  stops: AutoMovieArchetypeEnvironment.ILiftProps["stops"],
): IAutoMovieResult<ILiftStop[], IAutoMovieError, null> {
  const errors: IAutoMovieError[] = [];
  const warnings: IAutoMovieError[] = [];
  const apart = (a: IAutoMovieVector3, b: IAutoMovieVector3): boolean =>
    AutoMovieCoreVector3.distance(a, b) > LIFT_ALIGNMENT;
  function refuse(axis: string, value: unknown, reason: string, fix: string) {
    errors.push(
      createArchetypeError({
        archetype: "lift",
        kind: "site",
        axis,
        path: `$input.${axis}`,
        value,
        reason: `Lift ${id} ${reason}`,
        fix,
      }),
    );
  }
  if (apart(AutoMovieCoreTransform.axis(frame, "y"), { x: 0, y: 1, z: 0 }))
    refuse(
      "frame.rotation",
      frame.rotation,
      "must be upright",
      "Orient the shaft vertically.",
    );
  if (Object.keys(stops).length < 2)
    refuse(
      "stops",
      stops,
      "requires at least two stops",
      "Declare at least two stops.",
    );
  const result: ILiftStop[] = [];
  for (const [name, stop] of Object.entries(stops)) {
    if (typeof stop === "number") result.push({ id: name, height: stop });
    else if (stop.type === "height")
      result.push({ id: name, height: stop.height });
    else {
      const resolved = anchor(stop.anchor);
      warnings.push(...(resolved.warnings ?? []));
      if (!resolved.success) {
        errors.push(...resolved.errors);
        continue;
      }
      const sill: IAutoMovieTransform = resolved.value;
      const height: number = sill.translation.y - frame.translation.y;
      const { x, y } = frame.translation;
      if (
        apart(sill.translation, { x, y: y + height, z: frame.translation.z }) ||
        (["y", "z"] as const).some((axis) =>
          apart(
            AutoMovieCoreTransform.axis(sill, axis),
            AutoMovieCoreTransform.axis(frame, axis),
          ),
        )
      )
        refuse(
          `stops[${JSON.stringify(name)}].anchor`,
          stop,
          `stop ${name} sill must lie on the shaft's vertical axis and face the same landing`,
          "Align the sill with the upright shaft axis and landing direction.",
        );
      result.push({ id: name, height });
    }
  }
  return errors.length === 0
    ? {
        success: true,
        value: result.sort((a, b) => a.height - b.height),
        warnings,
      }
    : { success: false, value: null, errors, warnings };
}
