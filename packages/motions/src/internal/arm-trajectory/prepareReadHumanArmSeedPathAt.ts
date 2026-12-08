import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

import { prepareLerp as humanArmConnectPrepareLerp } from "./solver/human-arm-connect/prepareLerp";

/**
 * The configuration of a path, without its ratio coordinate, where its ratio
 * (its last coordinate, rising along it) reaches a value.
 */
export function prepareReadHumanArmSeedPathAt(
  path: readonly (readonly number[])[],
): (ratio: number) => number[] {
  if (path.length < 2) return (): number[] => path[0]!.slice(0, -1);
  const ratios: number[] = path.map(
    (q: readonly number[]): number => q[q.length - 1]!,
  );
  const last: number = path.length - 1;
  const reached = AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
    path.length,
    (index: number): number => ratios[index]!,
  );
  return (ratio: number): number[] => {
    const i: number = Math.min(last, Math.max(1, reached(ratio)));
    const piece: number = ratios[i]! - ratios[i - 1]!;
    return humanArmConnectPrepareLerp(
      path[i - 1]!,
      path[i]!,
    )(
      piece > 0
        ? Math.min(1, Math.max(0, (ratio - ratios[i - 1]!) / piece))
        : 1,
    ).slice(0, -1);
  };
}
