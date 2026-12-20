import type {
  IAutoMovieHeightRule,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { dimension } from "./dimension";
import { positiveSpacing } from "./positiveSpacing";
import { representableAxis } from "./representableAxis";
import { validateGradedRule } from "./validateGradedRule";

/**
 * Record unsupported numeric values in a surface height rule.
 *
 * Constant and plane coefficients must be finite. A heightfield uses finite
 * origins, positive finite spacings and at least two knots per axis. Counts
 * must be safe integers. Each axis must advance through distinct finite
 * coordinates, and the row-major sample array must be dense and finite. A graded
 * rule needs convex beds that leave one another's heights alone.
 */
export function validateSurfaceHeightRule(
  rule: IAutoMovieHeightRule,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  if (rule.kind === "constant" || rule.kind === "plane") return;
  if (rule.kind === "graded") {
    validateGradedRule(rule, path, collector);
    return;
  }

  const xSpacing: boolean = positiveSpacing(
    rule.spacingX,
    `${path}.spacingX`,
    collector,
  );
  const zSpacing: boolean = positiveSpacing(
    rule.spacingZ,
    `${path}.spacingZ`,
    collector,
  );
  const columns: boolean = dimension(
    rule.columns,
    `${path}.columns`,
    collector,
  );
  const rows: boolean = dimension(rule.rows, `${path}.rows`, collector);
  if (!columns || !rows) return;

  const count: number = rule.columns * rule.rows;
  if (rule.samples.length !== count) {
    collector.push(
      "range",
      `${path}.samples`,
      `a heightfield of ${rule.columns} by ${rule.rows} needs exactly ${count} row-major samples, but had ${rule.samples.length}`,
      rule.samples.length,
    );
    return;
  }

  if (xSpacing)
    representableAxis(
      rule.originX,
      rule.spacingX,
      rule.columns,
      `${path}.spacingX`,
      collector,
    );
  if (zSpacing)
    representableAxis(
      rule.originZ,
      rule.spacingZ,
      rule.rows,
      `${path}.spacingZ`,
      collector,
    );
}
