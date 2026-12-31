import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import type { IComparedRow } from "./IComparedRow";
import type { IMeasuringGround } from "./IMeasuringGround";
import type { IMeasuringScene } from "./IMeasuringScene";
import { measureAsk } from "./measureAsk";
import { createGroundReuse } from "./createGroundReuse";
import type { IGroundReuse } from "./IGroundReuse";
import { prepareGround } from "./prepareGround";
import { sweepScene } from "./sweepScene";

/** Read one statement on one pose, as far as it can be read. */
export function measureStatement(
  props: AutoMovieKinematicsStatementMeasuring.IProps,
  reuse?: IGroundReuse,
): IAutoMovieStagingResult<AutoMovieKinematicsStatementMeasuring.IMeasured, AutoMovieKinematicsStatementMeasuring.IMeasured> {
  const { staging, statement, pose, unknowns } = props;
  const ground: IMeasuringGround = prepareGround(props, [statement], "measure", reuse);
  const asks = ground.asks.get(statement)!;
  if (asks.length === 0 || (ground.selection?.numbers.length === 0 &&
    asks.every((ask) => ask.type === "solids")))
    return answerWith(
      { rows: [], derivative: new Float64Array(), drift: new Float64Array() },
      ground.findings,
    );
  const scene: IMeasuringScene = sweepScene(ground, pose, unknowns);
  const findings: StagedFinding[] = [...ground.findings];
  const compared: readonly IComparedRow[] = asks.flatMap((ask) =>
    measureAsk(staging, scene, ask, statement, findings),
  );

  const { width } = scene;
  const derivative: Float64Array = width === 0
    ? new Float64Array(0)
    : new Float64Array(width * compared.length);
  if (width > 0) {
    for (let row: number = 0; row < compared.length; ++row)
      derivative.set(compared[row]!.change.subarray(0, width), width * row);
  }
  let allDrift: boolean = true;
  const rows: AutoMovieKinematicsStatementMeasuring.IRow[] = new Array(compared.length);
  for (let row: number = 0; row < compared.length; ++row) {
    const entry = compared[row]!;
    if (!entry.drifts) allDrift = false;
    const { part, pair, value, unit, tolerance, asked: { least, most, leastRate, mostRate } } = entry;
    rows[row] = {
      part,
      pair,
      value,
      unit,
      least,
      most,
      tolerance,
      rate: value - least <= most - value ? leastRate : mostRate,
    };
  }
  let drift: Float64Array | null = null;
  if (allDrift) {
    drift = new Float64Array(compared.length);
    for (let row: number = 0; row < compared.length; ++row)
      drift[row] = compared[row]!.change[width]!;
  }
  return answerWith(
    { rows, derivative, drift },
    findings,
  );
}

export namespace measureStatement {
  /** Reuse invariant ground preparation, kept-moment sweeps, and sweep plans across one statement's sample sweep. */
  export function prepare(): typeof AutoMovieKinematicsStatementMeasuring.measure {
    const reuse: IGroundReuse = createGroundReuse();
    return (props) => measureStatement(props, reuse);
  }
}
