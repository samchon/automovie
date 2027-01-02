import type { IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";

import type { AutoMovieGeometryMonotoneInverse } from "../../math/calculus/AutoMovieGeometryMonotoneInverse";
import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";
import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";

/** Keep the first strict direction of each axis and search the output axis. */
export function prepareMonotoneInverse(
  samples: readonly (readonly [input: number, output: number])[],
): IAutoMovieResult<AutoMovieGeometryMonotoneInverse.Reader, IAutoMovieGeometryError, null> {
  const count: number = samples.length;
  const errors: IAutoMovieGeometryError[] = [];
  if (count < 2)
    errors.push({
      domain: "geometry", kind: "measurement", severity: "error",
      path: "$input.samples", value: count, expected: "At least two samples",
      reason: "A segment needs two endpoints.",
      fix: "Supply the endpoints of one monotone branch.",
    });
  const inputs: Float64Array = new Float64Array(count);
  const outputs: Float64Array = new Float64Array(count);
  let inputOrder: number = 0;
  let outputOrder: number = 0;
  for (let row: number = 0; row < count; ++row) {
    const sample: readonly [number, number] = samples[row]!;
    inputOrder = append(inputs, row, 0, sample[0], inputOrder);
    outputOrder = append(outputs, row, 1, sample[1], outputOrder);
  }
  if (errors.length > 0) return { success: false, value: null, errors };
  const last: number = count - 1;
  const minimum: number = outputs[outputOrder > 0 ? 0 : last]!;
  const maximum: number = outputs[outputOrder > 0 ? last : 0]!;
  return { success: true, value: read };

  function append(
    axis: Float64Array, row: number, column: number, value: number, order: number,
  ): number {
    axis[row] = value;
    // Both coordinates must fit the dyadic grid used for interpolation.
    if (Math.abs(value) <= Number.MAX_VALUE) {
      if (row === 0) return order;
      const prior: number = axis[row - 1]!;
      if (Math.abs(prior) <= Number.MAX_VALUE) {
        if (value > prior && order >= 0) return 1;
        if (value < prior && order <= 0) return -1;
      } else return order;
    } else {
      errors.push({
        domain: "geometry", kind: "measurement", severity: "error",
        path: `$input.samples[${row}][${column}]`, value,
        expected: "A representable interpolation coordinate",
        reason: "This coordinate cannot define a linear segment.",
        fix: "Supply a measured coordinate within the binary64 range.",
      });
      return order;
    }
    errors.push({
      domain: "geometry", kind: "measurement", severity: "error",
      path: `$input.samples[${row}][${column}]`, value,
      expected: order === 0 ? "A distinct coordinate" : order > 0
        ? "A strictly increasing coordinate" : "A strictly decreasing coordinate",
      reason: "The coordinate repeats or reverses along the branch.",
      fix: "Choose a single branch with strictly ordered inputs and outputs.",
    });
    return order;
  }

  function read(output: number): IAutoMovieResult<number, IAutoMovieGeometryError, null> {
    if (output >= minimum && output <= maximum) {
      let low: number = 0;
      let high: number = last;
      while (high - low > 1) {
        const middle: number = low + Math.floor((high - low) / 2);
        const knot: number = outputs[middle]!;
        if (output === knot) return { success: true, value: inputs[middle]! };
        if (outputOrder > 0 ? output < knot : output > knot) high = middle;
        else low = middle;
      }
      if (output === outputs[low]) return { success: true, value: inputs[low]! };
      if (output === outputs[high]) return { success: true, value: inputs[high]! };

      // In grid units the two weights sum to the span. Include 1 to
      // recover the input scale without rounding either difference.
      const a: number = outputOrder > 0 ? low : high;
      const b: number = outputOrder > 0 ? high : low;
      const grid: bigint[] = finiteBinary64Grid([outputs[a]!, output, outputs[b]!, inputs[a]!, inputs[b]!, 1]);
      const left: bigint = grid[1]! - grid[0]!;
      const right: bigint = grid[2]! - grid[1]!;
      const sum: bigint = right * grid[3]! + left * grid[4]!;
      const magnitude: number = roundDyadicQuotient(
        { significand: sum < 0n ? -sum : sum, exponent: 0 },
        { significand: (left + right) * grid[5]!, exponent: 0 },
      );
      return { success: true, value: sum < 0n ? -magnitude : magnitude };
    }
    return {
      success: false, value: null,
      errors: [{
        domain: "geometry", kind: "measurement", severity: "error",
        path: "$input.output", value: output, expected: `An output in [${minimum}, ${maximum}]`,
        reason: "The sampled branch does not bracket this output.",
        fix: "Choose an output on the branch or extend its samples.",
      }],
    };
  }
}
