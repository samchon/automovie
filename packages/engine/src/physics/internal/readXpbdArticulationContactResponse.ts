import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdArticulation } from "../AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdWorld } from "../AutoMovieEngineXpbdWorld";

export namespace readXpbdArticulationContactResponse {
  export function prepareObjectiveRow(
    objective: AutoMovieEngineXpbdWorld.IObjective,
  ): (
    row: Pick<IRow, "direction" | "moment">,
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

  export function combine(
    base: AutoMovieEngineXpbdArticulation.IResponse,
    responses: readonly AutoMovieEngineXpbdArticulation.IResponse[],
    x: readonly number[],
    set: ISet,
  ): IHeld {
    const records: IRecord[] = [];
    for (const patch of set.patches) {
      for (const r of patch.normals)
        records.push({
          contact: set.rows[r]!.contact,
          normal: true,
          impulse: x[r]!,
        });
      records.push({
        contact: set.rows[patch.tangents[0]!]!.contact,
        normal: false,
        impulse: Math.hypot(x[patch.tangents[0]!]!, x[patch.tangents[1]!]!),
      });
    }
    const response: AutoMovieEngineXpbdArticulation.IResponse = {
      change: base.change.map((change: number[], i: number): number[] =>
        change.map((value: number, m: number): number => {
          let sum: number = value;
          responses.forEach(
            (
              each: AutoMovieEngineXpbdArticulation.IResponse,
              s: number,
            ): void => {
              sum += x[s]! * each.change[i]![m]!;
            },
          );
          return sum;
        }),
      ),
      rates: base.rates.map((rates: number[], e: number): number[] =>
        rates.map((value: number, a: number): number => {
          let sum: number = value;
          responses.forEach(
            (
              each: AutoMovieEngineXpbdArticulation.IResponse,
              s: number,
            ): void => {
              sum += x[s]! * each.rates[e]![a]!;
            },
          );
          return sum;
        }),
      ),
    };
    return { response, records };
  }
}

type IRow = AutoMovieEngineXpbdArticulation.IRow;
type ISet = AutoMovieEngineXpbdArticulation.ISet;
type IHeld = AutoMovieEngineXpbdArticulation.IHeld;
type IRecord = AutoMovieEngineXpbdArticulation.IRecord;
