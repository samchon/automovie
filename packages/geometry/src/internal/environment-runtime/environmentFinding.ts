import type {
  AutoMovieEnvironmentFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import type { EnvironmentFault } from "./EnvironmentFault";

/** Tell a fault as a finding. One that hangs on another names that one as its cause. */
export function environmentFinding(
  producer: string, fault: EnvironmentFault, segments: readonly (string | number)[] = [],
): IAutoMovieCompilerRegistry.IRelative<AutoMovieEnvironmentFindingKind> {
  const { origin, feasible, fix, measured, message } = fault;
  return {
    ...familyFinding(producer, origin ? "dependency" : "placement", [...segments, ...fault.segments], measured ?? null,
      message, fix ?? "Supply a valid placement, layer and measurement in the selected environment."),
    ...(feasible ? { feasible } : {}),
    ...(origin ? { causes: [environmentFinding(producer, origin, segments)] } : {}),
  };
}
