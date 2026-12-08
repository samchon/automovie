import type {
  IAutoMovieDesignComparison,
  IAutoMovieDesignLineage,
} from "@automovie/interface";

import { compareDesignVariants } from "./compareDesignVariants";
import { requireValidDesignLineage } from "./requireValidDesignLineage";

export function designLineageCompare(
  lineage: IAutoMovieDesignLineage,
  left: string,
  right: string,
): IAutoMovieDesignComparison {
  requireValidDesignLineage(lineage);
  return compareDesignVariants(lineage, left, right);
}
