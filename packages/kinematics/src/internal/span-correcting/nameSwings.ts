import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieQuantity } from "@automovie/interface";

import { AutoMovieKinematicsCoordinateTolerance } from "../../services/AutoMovieKinematicsCoordinateTolerance";
import type { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";
import { speedAsked } from "../target-solving/speedAsked";
import type { ISpanWork } from "./ISpanWork";
import type { ISwing } from "./ISwing";

/**
 * Name each correction that swings out by more than its tolerance, at the statement that asked for
 * the rate which leads it there.
 *
 * It breaks nothing. A longer growth or a base that has the rate already cures it.
 *
 * @param works The spans as they are played.
 */
export function nameSwings(
  timed: ITimed,
  works: readonly Pick<ISpanWork, "span" | "swings">[],
): readonly AutoMovieKinematicsStagingReporting.IAssumed[] {
  const { staging, schedule } = timed;
  return works.flatMap(({ span, swings }) =>
    swings.flatMap((
      swing,
    ): readonly AutoMovieKinematicsStagingReporting.IAssumed[] => {
      const { body, freedom, second, knot } = swing;
      const { id, rig } = staging.bodies[body]!;
      const { most, tolerance } = sizeOf(timed, swing);
      const asking: readonly number[] = Array.from(span.statements).filter((
        number,
      ) => {
        const { start, end } = statementInterval(staging, schedule.seconds, number);
        return start <= knot && knot <= end;
      });
      // Where nobody states a speed, the first one that holds at the pose has led it there.
      const statement: number | undefined = asking.find((number) => speedAsked(timed, number, knot) !== null) ?? asking[0];
      if (most.value <= tolerance || statement === undefined) return [];
      const named = typeof freedom === "number" ? rig.coordinates[freedom]! : null;
      return [
        {
          statement,
          what: {
            type: "beyond",
            body: id,
            coordinate: named === null ? null : { of: named.of, ...(named.axis === null ? {} : { axis: named.axis }) },
            most,
            second,
          },
        },
      ];
    }),
  );
}

/** How far it swings in the unit of its report, with what would still count as nothing. */
function sizeOf(
  { staging }: ITimed,
  { body, freedom, amount }: ISwing,
): { readonly most: IAutoMovieQuantity; readonly tolerance: number } {
  const { tolerance } = staging.staging;
  if (freedom === "place")
    return { most: { value: amount, unit: "m" }, tolerance: tolerance.distance };
  // The four numbers of two attitudes are half of the angle between them apart.
  if (freedom === "attitude")
    return { most: { value: AutoMovieGeometryMath.degrees(2 * amount), unit: "deg" }, tolerance: tolerance.angle };
  const { rig } = staging.bodies[body]!;
  return {
    most: { value: amount, unit: rig.coordinates[freedom]!.unit },
    tolerance: AutoMovieKinematicsCoordinateTolerance.read({
      rig,
      coordinate: freedom,
      tolerance,
    }),
  };
}
