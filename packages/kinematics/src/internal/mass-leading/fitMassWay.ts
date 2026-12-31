import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { fitCurve } from "../curve-writing/fitCurve";
import type { IPasses } from "../leg-solving/IPasses";
import type { IMassState } from "./IMassState";

/**
 * Write a centre whose acceleration will be used to find the force on a support.
 *
 * At a height h a horizontal acceleration error a shifts the load by h a / g.
 * Use at least a metre of leverage, even before a bearer is known. Without
 * gravity, compare the velocity change over one second with the distance budget.
 */
export function fitMassWay(props: {
  readonly seconds: readonly number[];
  readonly read: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => IAutoMovieStagingResult<IMassState>;
  readonly gravity: IAutoMovieVector3;
  readonly contacts?: readonly AutoMovieKinematicsMassMovement.IContact[];
  readonly tolerance: number;
  readonly shortest?: number;
  readonly name: string;
  readonly tell: IPasses["tell"];
}): IAutoMovieStagingResult<IAutoMovieStagedCurve> {
  const { seconds, read, gravity, contacts, tolerance, shortest, name, tell } = props;
  const fall: number = AutoMovieGeometryVector3.length(gravity);
  let height: number = 1;
  if (fall > 0 && contacts?.length) {
    const first = read(seconds[0]!, "right");
    if (!first.success) return first;
    for (const { at } of contacts)
      for (const corner of at.corners)
        height =
          Math.max(height, Math.abs(AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(first.value.centre, corner), gravity)) / fall);
  }
  return fitCurve({
    kind: "place",
    periodic: true,
    seconds,
    read: (second, side) => {
      const one = read(second, side);
      if (!one.success) return one;
      const { centre, velocity } = one.value;
      return {
        success: true,
        value: {
          values: Float64Array.of(centre.x, centre.y, centre.z),
          rates: Float64Array.of(velocity.x, velocity.y, velocity.z),
        },
      };
    },
    tolerance,
    change: fall > 0 ? tolerance * fall / height : tolerance,
    ...(shortest !== undefined && { shortest }),
    name,
    tell,
  });
}
