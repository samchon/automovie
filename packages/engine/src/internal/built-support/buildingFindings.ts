import type {
  IAutoMovieBuiltFloatingBody,
  IAutoMovieBuiltPlacementBodyLocator,
  IAutoMovieBuiltSupportSweepReport,
  IAutoMovieEnvironmentSupportReport,
  IAutoMovieSetPieceSupport,
} from "@automovie/interface";

import { buildingFinding } from "./buildingFinding";
import { environmentSupportSweep } from "./environmentSupportSweep";

/*
 * Each composed building's bodies with the verdict its own sweep gives, keyed
 * by the staged node `lowerBuiltEnvironment` names them by.
 */
export function buildingFindings(
  buildings: readonly IAutoMovieEnvironmentSupportReport.IBuilding[],
  tolerance: number,
): IAutoMovieSetPieceSupport[] {
  const findings: IAutoMovieSetPieceSupport[] = [];
  for (const { environment, groundY } of buildings) {
    const report: IAutoMovieBuiltSupportSweepReport =
      environmentSupportSweep({
        environment,
        groundY,
        tolerance,
      });
    const floating: readonly IAutoMovieBuiltFloatingBody[] = report.floating.filter(
      (body: IAutoMovieBuiltFloatingBody): boolean =>
        body.body.kind === "element",
    );
    const unresolved: readonly IAutoMovieBuiltPlacementBodyLocator[] =
      report.unresolved.filter(
        (body: IAutoMovieBuiltPlacementBodyLocator): boolean =>
          body.kind === "element",
      );
    for (const element of environment.elements) {
      if (element.model === null) continue;
      const node: string = `${environment.id}/${element.id}`;
      findings.push(buildingFinding(node, element, floating, unresolved));
    }
  }
  return findings;
}
