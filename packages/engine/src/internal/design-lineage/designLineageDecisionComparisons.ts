import type {
  IAutoMovieDesignComparison,
  IAutoMovieDesignDecision,
  IAutoMovieDesignLineage,
} from "@automovie/interface";

import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { compareDesignVariants } from "./compareDesignVariants";
import { requireValidDesignLineage } from "./requireValidDesignLineage";

export function designLineageDecisionComparisons(
  lineage: IAutoMovieDesignLineage,
  decision: string,
): IAutoMovieDesignComparison[] {
  requireValidDesignLineage(lineage);
  const found: IAutoMovieDesignDecision | undefined = lineage.decisions.find(
    (candidate: IAutoMovieDesignDecision): boolean => candidate.id === decision,
  );
  if (found === undefined)
    throw new Error(
      `design lineage "${lineage.id}" has no decision "${decision}"`,
    );
  const options: string[] = [...found.options].sort(
    compareCodeUnits,
  );
  const comparisons: IAutoMovieDesignComparison[] = [];
  for (let index: number = 0; index < options.length; ++index)
    for (let other: number = index + 1; other < options.length; ++other)
      comparisons.push(
        compareDesignVariants(lineage, options[index]!, options[other]!),
      );
  return comparisons;
}
