import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { IComparedRow } from "./IComparedRow";
import type { IMeasuringGround } from "./IMeasuringGround";
import type { IMeasuringScene } from "./IMeasuringScene";
import { measureAsk } from "./measureAsk";
import { prepareGround } from "./prepareGround";
import { sweepScene } from "./sweepScene";

/** Read one statement on one pose. */
export function measureStatement(props: AutoMovieKinematicsStatementMeasuring.IProps): IAutoMovieStagingResult<AutoMovieKinematicsStatementMeasuring.IMeasured> {
  const { staging, statement, pose, unknowns } = props;
  const ground: IAutoMovieStagingResult<IMeasuringGround> = prepareGround(props, [statement]);
  if (!ground.success) return ground;
  const scene: IAutoMovieStagingResult<IMeasuringScene> = sweepScene(ground.value, pose, unknowns);
  if (!scene.success) return scene;
  const compared: IComparedRow[] = [];
  for (const ask of ground.value.asks.get(statement)!) {
    const rows: IAutoMovieStagingResult<readonly IComparedRow[]> = measureAsk(staging, scene.value, ask, statement);
    if (!rows.success) return rows;
    compared.push(...rows.value);
  }

  const { width } = scene.value;
  const derivative: Float64Array = new Float64Array(width * compared.length);
  compared.forEach(({ change }, row: number): void => derivative.set(change.subarray(0, width), width * row));
  return {
    success: true,
    value: {
      rows: compared.map(({ part, pair, value, unit, tolerance, asked: { least, most, leastRate, mostRate } }): AutoMovieKinematicsStatementMeasuring.IRow => ({
        part, pair, value, unit, least, most, tolerance, rate: value - least <= most - value ? leastRate : mostRate,
      })),
      derivative,
      drift: compared.every(({ drifts }) => drifts) ? Float64Array.from(compared, ({ change }) => change[width]!) : null,
    },
  };
}
