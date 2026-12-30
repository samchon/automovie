import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import { directedSum } from "../motion-measuring/boundDifference";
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
import { tellMeasured } from "./tellMeasured";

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
    case "seen": {
      const rows = takeStaged(measureSeen(scene, ask, statement), findings) ?? [];
      const volume = rows[0]?.volume;
      if (volume) {
        const [low, high] = volume;
        const { least, most } = ask.asked;
        // The tolerance itself is representable. Rounding a gap upward preserves
        // both equality and a strict miss smaller than a step at that tolerance.
        const inside = directedSum(least, -low, true) <= ask.tolerance &&
          directedSum(high, -most, true) <= ask.tolerance;
        const outside = directedSum(least, -high, true) > ask.tolerance ||
          directedSum(low, -most, true) > ask.tolerance;
        if (!inside && !outside)
          findings.push(tellMeasured(
            statement, "undecided", "A volume interval that decides the requested bounds",
            `The volume lies between ${low} and ${high} m3. The midpoint alone cannot decide the goal within ${ask.tolerance} m3.`,
            "Use a finer solid description at the cut plane.",
          ));
      }
      return rows;
    }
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
