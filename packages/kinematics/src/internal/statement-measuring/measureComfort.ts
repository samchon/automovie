import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { costOfValue } from "../motion-measuring/costOfValue";
import type { IComparedRow } from "./IComparedRow";
import type { IMeasuringScene } from "./IMeasuringScene";
import type { StatementAsk } from "./StatementAsk";
import { refuseMeasured } from "./refuseMeasured";

/** The one row of a goal on the comfort of a body: the sum of what each of its coordinates costs. */
export function measureComfort(
  staging: IAutoMovieResolvedStaging,
  scene: IMeasuringScene,
  { body, uses, asked, tolerance }: Extract<StatementAsk, { readonly type: "comfort" }>,
  statement: number,
): IAutoMovieStagingResult<readonly IComparedRow[]> {
  const state: IAutoMovieResolvedPose.IBody | undefined = scene.poseByBody === undefined
    ? scene.pose.bodies.find((one) => one.body === body)
    : scene.poseByBody[body];
  if (state === undefined)
    return refuseMeasured(
      statement, "missing", `The coordinates of ${staging.bodies[body]!.id}`, `A goal wants a comfort of ${staging.bodies[body]!.id}, which has no pose at this moment.`,
      "Place that body first, or name one that is present.",
    );
  const own: IMeasuringScene.IColumns | undefined = scene.columnsByBody === undefined
    ? scene.columns.find((one) => one.body === body)
    : scene.columnsByBody[body];
  const change: Float64Array = new Float64Array(scene.width + 1);
  let value: number = 0;
  for (const { coordinate, parts } of uses) {
    const { cost, slope } = costOfValue(parts, state.values[coordinate]!);
    value += cost;
    const column: number = own?.freedoms.indexOf(6 + coordinate) ?? -1;
    if (column >= 0) change[own!.first + column] = slope;
    else if (state.rates !== null)
      change[scene.width] =
        change[scene.width]! + slope * state.rates[coordinate]!;
  }
  return {
    success: true,
    value: [
      {
        part: null,
        pair: -1,
        value,
        unit: "1",
        asked,
        tolerance,
        change,
        drifts: state.rates !== null,
      },
    ],
  };
}
