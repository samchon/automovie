import type {
  IAutoMovieHeightRule,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

/*
 * Check the numeric fields consumed by the world and scene height readers:
 * positive heightfield spacing, integer axis counts of at least two, one sample
 * per lattice point and spacing that produces distinct knots.
 */
export function validateSurfaceHeightRule(
  rule: IAutoMovieHeightRule,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  if (rule.kind === "constant" || rule.kind === "plane") return;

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

function positiveSpacing(
  value: number,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): boolean {
  if (value > 0) return true;
  collector.push("range", path, "heightfield spacing must be positive", value);
  return false;
}

/*
 * The counts size the sample lattice and its loops, so they must be integers.
 */
function dimension(
  value: number,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): boolean {
  if (Number.isSafeInteger(value) && value >= 2) return true;
  collector.push(
    "range",
    path,
    "a heightfield axis needs a safe integer count of at least two",
    value,
  );
  return false;
}

/* The builder and reader locate knots by this same binary64 expression. */
function representableAxis(
  origin: number,
  spacing: number,
  count: number,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  let previous: number = origin;
  for (let index: number = 1; index < count; ++index) {
    const knot: number = origin + index * spacing;
    if (Math.abs(knot) === Infinity || knot <= previous) {
      collector.push(
        "range",
        path,
        `heightfield spacing must produce distinct knots that do not overflow binary64 at index ${index}`,
        spacing,
      );
      return;
    }
    previous = knot;
  }
}
