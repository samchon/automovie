import type { IAutoMovieTransition } from "@automovie/interface";

/** Weights of the outgoing and the incoming picture at a share of their overlap. */
export function transitionWeights(
  transition: Pick<IAutoMovieTransition, "kind" | "curve">,
  progress: number,
): readonly [outgoing: number, incoming: number] {
  const { kind, curve } = transition;
  if (curve === undefined)
    return kind === "fade" ?
      [Math.max(0, 1 - 2 * progress), Math.max(0, 2 * progress - 1)] : [1 - progress, progress];
  const later: number = curve.findIndex(({ at }): boolean => at > progress);
  // The left limit at the end of the overlap lies after every key.
  const next: number = later === -1 ? curve.length - 1 : later;
  const a: NonNullable<typeof curve>[number] = curve[next - 1]!;
  const b: NonNullable<typeof curve>[number] = curve[next]!;
  const share: number = (progress - a.at) / (b.at - a.at);
  return [
    (1 - share) * a.outgoing + share * b.outgoing,
    (1 - share) * a.incoming + share * b.incoming,
  ];
}
