import type {
  IAutoMovieDesignChange,
  IAutoMovieDesignComparison,
  IAutoMovieDesignDifference,
  IAutoMovieDesignLineage,
  IAutoMovieDesignSubject,
} from "@automovie/interface";

import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { keyed } from "./keyed";
import { requireDesignVariant } from "./requireDesignVariant";

export function compareDesignVariants(
  lineage: IAutoMovieDesignLineage,
  left: string,
  right: string,
): IAutoMovieDesignComparison {
  const first: IAutoMovieDesignLineage["variants"][number] =
    requireDesignVariant(lineage, left);
  const second: IAutoMovieDesignLineage["variants"][number] =
    requireDesignVariant(lineage, right);
  if (first.base !== second.base)
    throw new Error(
      `design lineage "${lineage.id}" cannot compare variant "${left}" of revision "${first.base}" with variant "${right}" of revision "${second.base}"`,
    );
  const leftValues: Map<string, IAutoMovieDesignChange> = keyed(
    first.changes,
  );
  const rightValues: Map<string, IAutoMovieDesignChange> = keyed(
    second.changes,
  );
  const differences: IAutoMovieDesignDifference[] = [];
  for (const key of new Set([...leftValues.keys(), ...rightValues.keys()])) {
    const leftChange: IAutoMovieDesignChange | undefined = leftValues.get(
      key,
    );
    const rightChange: IAutoMovieDesignChange | undefined =
      rightValues.get(key);
    const leftValue: string | null =
      leftChange === undefined ? null : leftChange.value;
    const rightValue: string | null =
      rightChange === undefined ? null : rightChange.value;
    if (leftValue === rightValue) continue;
    const sample: IAutoMovieDesignChange = (leftChange ?? rightChange)!;
    differences.push({
      subject: sample.subject,
      aspect: sample.aspect,
      left: leftValue,
      right: rightValue,
    });
  }
  differences.sort(
    (a: IAutoMovieDesignDifference, b: IAutoMovieDesignDifference): number =>
      compareCodeUnits(a.subject, b.subject) ||
      compareCodeUnits(a.aspect, b.aspect),
  );
  const touched: Set<string> = new Set(
    [...first.changes, ...second.changes].map(
      (change: IAutoMovieDesignChange): string => change.subject,
    ),
  );
  return {
    revision: first.base,
    left,
    right,
    common: lineage.subjects
      .map((subject: IAutoMovieDesignSubject): string => subject.id)
      .filter((id: string): boolean => !touched.has(id))
      .sort(compareCodeUnits),
    differences,
  };
}
