import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieBlendColumn } from "../../geometry/solid/IAutoMovieBlendColumn";
import type { IAutoMovieBlendCrossJet } from "../../geometry/solid/IAutoMovieBlendCrossJet";
import type { IAutoMovieSolidJoin } from "../../geometry/solid/IAutoMovieSolidJoin";

/**
 * Free the derivatives that a rail does not keep, and give them the values of
 * the one polynomial of least degree through what both rails do keep.
 *
 * With `m` derivatives kept at the start and `n` at the end that polynomial
 * has the degree `m + n + 1`: the straight chord for two positions, the cubic
 * for two tangents, the quintic for two curvatures. The blend's quintic
 * reproduces every lower one exactly, so its readers take the settled column as
 * they take any other. Two curvatures leave nothing free and return the column
 * as it is.
 */
export function settleSolidBlendColumn(
  column: IAutoMovieBlendColumn,
  continuity: IAutoMovieSolidJoin.IContinuity,
): IAutoMovieBlendColumn {
  const atStart: number = ORDER[continuity.host];
  const atEnd: number = ORDER[continuity.part];
  if (atStart === 2 && atEnd === 2) return column;
  const axes: { start: Taylor; end: Taylor }[] = [0, 1, 2].map((axis) =>
    leastPolynomial(
      taylor(column.start, axis).slice(0, atStart + 1),
      taylor(column.end, axis).slice(0, atEnd + 1),
    ),
  );
  return {
    start: settle(
      column.start,
      atStart,
      axes.map((axis) => axis.start),
    ),
    end: settle(
      column.end,
      atEnd,
      axes.map((axis) => axis.end),
    ),
  };
}

/** Derivatives that each word keeps. */
const ORDER = { position: 0, tangent: 1, curvature: 2 } as const;

/** Value, first derivative and half the second. */
type Taylor = [number, number, number];

/** One axis of a jet as its Taylor coefficients. */
function taylor(jet: IAutoMovieBlendCrossJet, axis: number): Taylor {
  return [jet.point[axis]!, jet.first[axis]!, jet.second[axis]! / 2];
}

/** Keep the first `order` derivatives, and take the others from the polynomial. */
function settle(
  kept: IAutoMovieBlendCrossJet,
  order: number,
  axes: readonly Taylor[],
): IAutoMovieBlendCrossJet {
  function free(index: 1 | 2, factor: number): AutoMovieVector3Tuple {
    return [
      factor * axes[0]![index],
      factor * axes[1]![index],
      factor * axes[2]![index],
    ];
  }
  return {
    point: kept.point,
    first: order >= 1 ? kept.first : free(1, 1),
    second: order >= 2 ? kept.second : free(2, 2),
  };
}

/**
 * Newton's polynomial through Taylor coefficients at 0 and at 1, by divided
 * differences with repeated nodes.
 *
 * @reference Stoer and Bulirsch, *Introduction to Numerical Analysis*, 3rd ed.,
 *   2.1.5: a difference whose nodes all coincide is `f^(j) / j!`.
 */
function leastPolynomial(
  start: readonly number[],
  end: readonly number[],
): { start: Taylor; end: Taylor } {
  const nodes: number[] = [...start.map(() => 0), ...end.map(() => 1)];
  let row: number[] = nodes.map((node) => (node === 0 ? start[0]! : end[0]!));
  const weights: number[] = [row[0]!];
  for (let span: number = 1; span < nodes.length; ++span) {
    const before: number[] = row;
    row = before.slice(1).map((later, i) =>
      nodes[i] !== nodes[i + span]
        ? later - before[i]!
        : (nodes[i] === 0 ? start : end)[span]!,
    );
    weights.push(row[0]!);
  }
  /** Read the polynomial's Taylor coefficients at one node by Horner's scheme. */
  function at(w: number): Taylor {
    const out: Taylor = [0, 0, 0];
    for (let j: number = weights.length - 1; j >= 0; --j) {
      const x: number = w - nodes[j]!;
      out[2] = out[2] * x + out[1];
      out[1] = out[1] * x + out[0];
      out[0] = out[0] * x + weights[j]!;
    }
    return out;
  }
  return { start: at(0), end: at(1) };
}
