import type { AutoMovieVector2Tuple, IAutoMovieHumanConicSection, IAutoMovieViewChain } from "@automovie/interface";

import { leastOf } from "./leastOf";
import { meet } from "./meet";
import { EDGE } from "./EDGE";
import { FAIR } from "./FAIR";

export function matchShoulders(
  chain: IAutoMovieViewChain.IInput,
  layout: IAutoMovieHumanConicSection.ILayout,
  k: number,
  share: number,
): [number, number] {
  const count: number = chain.points.length;
  const previous: number = (k + count - 1) % count;
  if (share === 0) return [chain.shoulders[previous]!, chain.shoulders[k]!];
  function triangle(
    a: number,
  ): [
    AutoMovieVector2Tuple,
    AutoMovieVector2Tuple,
    AutoMovieVector2Tuple,
  ] {
    const p0: AutoMovieVector2Tuple = chain.points[
      a
    ] as AutoMovieVector2Tuple;
    const next: number = (a + 1) % count;
    const p2: AutoMovieVector2Tuple = chain.points[next]!;
    return [
      p0,
      meet(
        p0,
        chain.tangents[a] as AutoMovieVector2Tuple,
        p2,
        chain.tangents[next]!,
      ),
      p2,
    ];
  }
  function turn(
    [p0, p1, p2]: [
      AutoMovieVector2Tuple,
      AutoMovieVector2Tuple,
      AutoMovieVector2Tuple,
    ],
    leg: number,
  ): number {
    return Math.abs(
      (p1[0] - p0[0]) * (p2[1] - p1[1]) - (p1[1] - p0[1]) * (p2[0] - p1[0]),
    ) /
    leg ** 3;
  }
  const [b0, b1, b2]: [
    AutoMovieVector2Tuple,
    AutoMovieVector2Tuple,
    AutoMovieVector2Tuple,
  ] = triangle(previous);
  const [a0, a1, a2]: [
    AutoMovieVector2Tuple,
    AutoMovieVector2Tuple,
    AutoMovieVector2Tuple,
  ] = triangle(k);
  const before: number = turn(
    [b0, b1, b2],
    Math.hypot(b2[0] - b1[0], b2[1] - b1[1]),
  );
  const after: number = turn(
    [a0, a1, a2],
    Math.hypot(a1[0] - a0[0], a1[1] - a0[1]),
  );
  function weight(rho: number): number {
    return rho / (1 - rho);
  }
  const target: number = Math.sqrt(
    (before / weight(chain.shoulders[previous]!) ** 2) *
      (after / weight(chain.shoulders[k]!) ** 2),
  );
  if (!(target > 0) || !Number.isFinite(target))
    return [chain.shoulders[previous]!, chain.shoulders[k]!];
  function shoulder(factor: number, arc: number): number {
    const matched: number = Math.sqrt(factor / target);
    const original: number = weight(chain.shoulders[arc]!);
    const w: number =
      share === 1 ? matched : original * (matched / original) ** share;
    return Math.min(
      FAIR,
      Math.max(leastOf(layout, arc) ?? EDGE, w / (1 + w)),
    );
  }
  return [shoulder(before, previous), shoulder(after, k)];
}
