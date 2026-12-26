import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import type { IComparedRow } from "./IComparedRow";
import type { IMeasuringGround } from "./IMeasuringGround";
import type { IMeasuringScene } from "./IMeasuringScene";
import { measureAsk } from "./measureAsk";
import { prepareGround } from "./prepareGround";
import { sweepScene } from "./sweepScene";

/** Read one statement on one pose, as far as it can be read. */
export function measureStatement(
  props: AutoMovieKinematicsStatementMeasuring.IProps,
): IAutoMovieStagingResult<AutoMovieKinematicsStatementMeasuring.IMeasured, AutoMovieKinematicsStatementMeasuring.IMeasured> {
  const { staging, statement, pose, unknowns } = props;
  const ground: IMeasuringGround = prepareGround(props, [statement], "measure");
  const asks = ground.asks.get(statement)!;
  if (asks.length === 0)
    return answerWith(
      { rows: [], derivative: new Float64Array(), drift: new Float64Array() },
      ground.findings,
    );
  const scene: IMeasuringScene = sweepScene(ground, pose, unknowns);
  const findings: StagedFinding[] = [...ground.findings];
  const compared: readonly IComparedRow[] = asks.flatMap(
    (ask) => measureAsk(staging, scene, ask, statement, findings),
  );

  const { width } = scene;
  const derivative: Float64Array = new Float64Array(width * compared.length);
  compared.forEach(({ change }, row: number): void =>
    derivative.set(change.subarray(0, width), width * row),
  );
  return answerWith(
    {
      rows: compared.map(
        (
          { part, pair, value, unit, tolerance, asked: { least, most, leastRate, mostRate } },
        ): AutoMovieKinematicsStatementMeasuring.IRow => ({
          part,
          pair,
          value,
          unit,
          least,
          most,
          tolerance,
          rate: value - least <= most - value ? leastRate : mostRate,
        }),
      ),
      derivative,
      drift: compared.every(({ drifts }) => drifts)
        ? Float64Array.from(compared, ({ change }) => change[width]!)
        : null,
    },
    findings,
  );
}
