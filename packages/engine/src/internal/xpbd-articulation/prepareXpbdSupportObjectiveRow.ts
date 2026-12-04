import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";

/** Bind the force, yaw and pressure coordinates of a support objective. */
export function prepareXpbdSupportObjectiveRow(
  objective: AutoMovieEngineXpbdWorld.IObjective,
): (
  row: Pick<AutoMovieEngineXpbdArticulation.IRow, "direction" | "moment">,
  point: IAutoMovieVector3,
  counted: boolean,
) => number[] {
  const { yaw, pressure } = objective;
  return (row, point, counted) => {
    const d: IAutoMovieVector3 = row.direction;
    function about(center: IAutoMovieVector3): IAutoMovieVector3 {
      return row.moment === true
        ? d
        : AutoMovieEngineVector3.cross(
            AutoMovieEngineVector3.subtract(point, center),
            d,
          );
    }
    const force: number[] = row.moment === true ? [0, 0, 0] : [d.x, d.y, d.z];
    const moments: number[] = yaw ? [about(yaw.center).y] : [];
    const moment: IAutoMovieVector3 | undefined =
    pressure && counted ? about(pressure.point) : undefined;
    return [
      ...force,
      ...moments,
      ...(pressure ? (moment ? [moment.x, moment.z] : [0, 0]) : []),
    ];
  };
}
