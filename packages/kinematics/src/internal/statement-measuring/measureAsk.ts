import type { IAutoMovieResolvedStaging, IAutoMovieStagingResult } from "@automovie/interface";

import type { IComparedRow } from "./IComparedRow";
import type { IMeasuringScene } from "./IMeasuringScene";
import type { StatementAsk } from "./StatementAsk";
import { measureAim } from "./measureAim";
import { measureHold } from "./measureHold";
import { measurePlace } from "./measurePlace";
import { measureSolids } from "./measureSolids";
import { measureValues } from "./measureValues";

/** Compare one pose with one thing that a statement asks of it. */
export function measureAsk(
  staging: IAutoMovieResolvedStaging,
  scene: IMeasuringScene,
  ask: StatementAsk,
  statement: number,
): IAutoMovieStagingResult<readonly IComparedRow[]> {
  switch (ask.type) {
    case "hold":
      return measureHold(scene, ask, statement);
    case "place":
      return measurePlace(scene, ask);
    case "measure":
      return measureAim(staging, scene, ask, statement);
    case "values":
      return measureValues(staging, scene, ask, statement);
    case "solids":
      return measureSolids(scene, ask, statement);
  }
}
