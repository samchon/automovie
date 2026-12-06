import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { cross as crossVector3 } from "../vectors/vector3/cross";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";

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
        : crossVector3(
            subtractVector3(point, center),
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
