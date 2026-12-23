import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import type { IRatio } from "./IRatio";
import type { ISpan } from "./ISpan";
import { displayTime } from "./displayTime";
import { scaleTime } from "./scaleTime";
import { subtractTime } from "./subtractTime";
import { transitionWeights } from "./transitionWeights";

/**
 * Name the live and the shown play at one time and weigh every active picture.
 *
 * `active` holds one entry, or consecutive plays that transitions join. Each
 * transition mixes its incoming picture over the mix of all before it, so the
 * outgoing weight scales every weight found so far.
 */
export function pictureIdentity(active: readonly ISpan[], time: IRatio, left: boolean): {
  live: string | null; shown: string | null; weights: readonly number[];
  transition: IAutoMovieCompilerFilm.IFrame["transition"];
} {
  let weights: number[] = [1];
  let transition: IAutoMovieCompilerFilm.IFrame["transition"] = null;
  let central: number = 0;
  for (let i: number = 1; i < active.length; ++i) {
    const before: ISpan = active[i - 1]!;
    const span: ISpan = active[i]!;
    const duration: IRatio = subtractTime(before.activeEnd, span.activeStart);
    const progress: number = displayTime(scaleTime(subtractTime(time, span.activeStart), { n: duration.d, d: duration.n }));
    const joint = before.entry.play!.transition!;
    const [outgoing, incoming] = transitionWeights(joint, progress);
    weights = [...weights.map((weight: number): number => weight * outgoing), incoming];
    transition = active.length === 2 ? { kind: joint.kind, progress } : null;
    const cut: bigint = subtractTime(time, before.end).n;
    if (cut > 0n || (cut === 0n && !left)) central = i;
  }
  let heaviest: number = central;
  for (const [i, weight] of weights.entries()) if (weight > weights[heaviest]!) heaviest = i;
  function name(i: number): string | null {
    const { entry } = active[i]!;
    return entry.play ? entry.entryId : null;
  }
  return { live: name(central), shown: name(heaviest), weights, transition };
}
