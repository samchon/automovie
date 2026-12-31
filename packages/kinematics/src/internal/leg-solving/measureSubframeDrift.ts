/**
 * Measure subframe interpolation drift between discrete keyframes and a continuous evaluator.
 *
 * On each interval `[seconds[k], seconds[k + 1]]`, evaluates `substeps` interior points
 * `u = m / (substeps + 1)` and measures the Euclidean deviation between the continuous curve
 * and the linear chord connecting its frame endpoints. Detects cubic overshoot or mid-frame
 * floor penetration that keyframe-only sampling can miss.
 *
 * Endpoint values are copied into two fixed-size scratch buffers swapped once per interval so
 * prepared evaluators that reuse a single returned `Float64Array` remain safe without per-interval
 * `prev.set(next)` copies.
 */
export function measureSubframeDrift(
  props: measureSubframeDrift.IProps,
): measureSubframeDrift.IResult {
  const { seconds, evaluate, substeps = 3 } = props;
  const frameCount: number = seconds.length;
  if (frameCount < 2 || substeps <= 0) {
    return {
      maxDrift: 0,
      rmsDrift: 0,
      worstSecond: frameCount > 0 ? seconds[0]! : 0,
      evaluatedSubframes: 0,
    };
  }

  const first: readonly number[] | Float64Array = evaluate(seconds[0]!);
  const dim: number = first.length;
  let prev: Float64Array = new Float64Array(dim);
  let next: Float64Array = new Float64Array(dim);
  for (let d: number = 0; d < dim; ++d) prev[d] = first[d]!;

  let maxDriftSq: number = 0;
  let worstSecond: number = seconds[0]!;
  let sumSq: number = 0;
  let evaluatedSubframes: number = 0;
  const invParts: number = 1 / (substeps + 1);

  for (let k: number = 0; k < frameCount - 1; ++k) {
    const t0: number = seconds[k]!;
    const t1: number = seconds[k + 1]!;
    const endSample: readonly number[] | Float64Array = evaluate(t1);
    for (let d: number = 0; d < dim; ++d) next[d] = endSample[d]!;
    const span: number = t1 - t0;

    for (let m: number = 1; m <= substeps; ++m) {
      const u: number = m * invParts;
      const oneMinusU: number = 1 - u;
      const t: number = t0 + u * span;
      const actual: readonly number[] | Float64Array = evaluate(t);
      let sq: number = 0;
      for (let d: number = 0; d < dim; ++d) {
        const linear: number = oneMinusU * prev[d]! + u * next[d]!;
        const diff: number = actual[d]! - linear;
        sq += diff * diff;
      }
      if (sq > maxDriftSq) {
        maxDriftSq = sq;
        worstSecond = t;
      }
      sumSq += sq;
      ++evaluatedSubframes;
    }
    const swapped: Float64Array = prev;
    prev = next;
    next = swapped;
  }

  return {
    maxDrift: Math.sqrt(maxDriftSq),
    rmsDrift: evaluatedSubframes > 0 ? Math.sqrt(sumSq / evaluatedSubframes) : 0,
    worstSecond,
    evaluatedSubframes,
  };
}

export namespace measureSubframeDrift {
  /** Inputs for subframe interpolation drift measurement. */
  export interface IProps {
    /** Monotonically rising keyframe timestamps, in seconds. */
    readonly seconds: Float64Array | readonly number[];

    /** Continuous curve evaluator returning a coordinate vector at `second`. */
    readonly evaluate: (second: number) => Float64Array | readonly number[];

    /** Number of interior subframes tested per keyframe interval. Defaults to `3` (quarters). */
    readonly substeps?: number;
  }

  /** Subframe deviation summary. */
  export interface IResult {
    /** Maximum Euclidean deviation from linear chord across all tested subframes. */
    readonly maxDrift: number;

    /** Root-mean-square Euclidean deviation across all tested subframes. */
    readonly rmsDrift: number;

    /** Earliest timestamp at which `maxDrift` occurred. */
    readonly worstSecond: number;

    /** Total number of interior subframes evaluated (`(seconds.length - 1) * substeps`). */
    readonly evaluatedSubframes: number;
  }
}
