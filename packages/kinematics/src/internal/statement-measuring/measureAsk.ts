import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import { takeStaged } from "../staged-answers/takeStaged";
import { measureTie } from "../stated-ties/measureTie";
import type { IComparedRow } from "./IComparedRow";
import type { IMeasuringScene } from "./IMeasuringScene";
import type { StatementAsk } from "./StatementAsk";
import { measureAim } from "./measureAim";
import { measureComfort } from "./measureComfort";
import { measureHold } from "./measureHold";
import { measurePlace } from "./measurePlace";
import { measureSeen } from "./measureSeen";
import { measureSolids } from "./measureSolids";
import { measureValues } from "./measureValues";

/** Compare one pose with one thing that a statement asks of it. What cannot be read gives no row and is told. */
export function measureAsk(
  staging: IAutoMovieResolvedStaging,
  scene: IMeasuringScene,
  ask: StatementAsk,
  statement: number,
  findings: StagedFinding[],
): readonly IComparedRow[] {
  switch (ask.type) {
    case "hold":
      return measureHold(scene, ask, statement, findings);
    case "place":
      return takeStaged(measurePlace(scene, ask), findings) ?? [];
    case "measure":
      return takeStaged(measureAim(staging, scene, ask, statement), findings) ??
        [];
    case "seen":
      return takeStaged(measureSeen(scene, ask), findings) ?? [];
    case "comfort":
      return takeStaged(measureComfort(staging, scene, ask, statement), findings) ??
        [];
    case "values":
      return measureValues(staging, scene, ask, statement, findings);
    case "tie":
      return measureTie(staging, scene, ask, statement, findings);
    case "solids":
      return measureSolids(scene, ask, statement, findings);
  }
}
