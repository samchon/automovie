import type { IAutoMovieHumanLoftMesh } from "@automovie/interface";

/**
 * Zipper between two closed vertex loops in one chart: the root loop and
 * the hole's edge round it. Both are put in the same orientation and
 * started at their nearest pair, then merged by the share of their chart
 * perimeter walked so far. The chart's second coordinate is a phase of
 * `period` (a chain's), or not periodic for `Infinity` (an opening's plane).
 */
export function humanBodyRootsSeam(
  mesh: IAutoMovieHumanLoftMesh.IContext,
  inner: readonly number[],
  innerCharts: readonly [number, number][],
  outer: readonly number[],
  outerCharts: readonly [number, number][],
  period: number = 2 * Math.PI,
): void {
  // Phases of both loops on the branch of the inner loop's mean.
  const centre: number =
    innerCharts.reduce(
      (a: number, p: [number, number]): number => a + p[1],
      0,
    ) / innerCharts.length;
  function near(p: [number, number]): [number, number] {
    return period !== Infinity
      ? [p[0], p[1] + period * Math.round((centre - p[1]) / period)]
      : [p[0], p[1]];
  }
  const I: [number, number][] = innerCharts.map(near);
  let O: [number, number][] = outerCharts.map(near);
  let outerVertices: number[] = [...outer];
  function area(loop: [number, number][]): number {
    return loop.reduce((a: number, p: [number, number], i: number): number => {
      const q: [number, number] = loop[(i + 1) % loop.length]!;
      return a + (p[1] * q[0] - q[1] * p[0]);
    }, 0);
  }
  if (Math.sign(area(I)) !== Math.sign(area(O))) {
    O = O.reverse();
    outerVertices = outerVertices.reverse();
  }
  // Start the outer loop at the vertex nearest the inner loop's first.
  let first: number = 0;
  let best: number = Infinity;
  O.forEach((p: [number, number], i: number): void => {
    const d: number = Math.hypot(p[0] - I[0]![0], p[1] - I[0]![1]);
    if (d < best) {
      best = d;
      first = i;
    }
  });
  O = [...O.slice(first), ...O.slice(0, first)];
  outerVertices = [
    ...outerVertices.slice(first),
    ...outerVertices.slice(0, first),
  ];
  function fractions(loop: [number, number][]): number[] {
    const lengths: number[] = loop.map(
      (p: [number, number], i: number): number => {
        const q: [number, number] = loop[(i + 1) % loop.length]!;
        return Math.hypot(q[0] - p[0], q[1] - p[1]);
      },
    );
    const total: number =
      lengths.reduce((a: number, b: number): number => a + b, 0) || 1;
    const out: number[] = [0];
    for (let i: number = 0; i < loop.length; i++)
      out.push(out[i]! + lengths[i]! / total);
    return out;
  }
  const fi: number[] = fractions(I);
  const fo: number[] = fractions(O);
  let i: number = 0;
  let j: number = 0;
  const n: number = I.length;
  const m: number = O.length;
  while (i < n || j < m) {
    const advanceInner: boolean = j >= m || (i < n && fi[i + 1]! <= fo[j + 1]!);
    if (advanceInner) {
      mesh.indices.push(
        inner[i % n]!,
        outerVertices[j % m]!,
        inner[(i + 1) % n]!,
      );
      i++;
    } else {
      mesh.indices.push(
        inner[i % n]!,
        outerVertices[j % m]!,
        outerVertices[(j + 1) % m]!,
      );
      j++;
    }
  }
}
