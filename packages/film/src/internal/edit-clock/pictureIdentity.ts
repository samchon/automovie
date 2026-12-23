import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import type { IRatio } from "./IRatio";
import type { ISpan } from "./ISpan";
import { displayTime } from "./displayTime";
import { scaleTime } from "./scaleTime";
import { subtractTime } from "./subtractTime";

/**
 * Name the live and the shown play at one time and weigh its two pictures.
 *
 * @todo The frame carries two weights and a transition two kinds. Once an edit
 * is a list of layers with weight curves, this returns every active layer with
 * its weight, and a dissolve or fade is a curve that the author's builder wrote.
 */
export function pictureIdentity(active: readonly ISpan[], time: IRatio, left: boolean): {
  live: string | null; shown: string | null; weights: readonly [number, number];
  transition: IAutoMovieCompilerFilm.IFrame["transition"];
} {
  const first: ISpan = active[0]!;
  const second: ISpan | undefined = active[1];
  const outgoing: string | null = first.entry.play ? first.entry.entryId : null;
  if (!second) return { live: outgoing, shown: outgoing, weights: [1, 0], transition: null };
  const incoming: string = second.entry.entryId;
  const cut: bigint = subtractTime(time, first.end).n;
  const live: string | null = cut < 0n || (left && cut === 0n) ? outgoing : incoming;
  const duration: IRatio = subtractTime(first.activeEnd, second.activeStart);
  const progress: number = displayTime(scaleTime(subtractTime(time, second.activeStart), { n: duration.d, d: duration.n }));
  const weights: readonly [number, number] = first.entry.play?.transition?.kind === "fade" ?
    [Math.max(0, 1 - 2 * progress), Math.max(0, 2 * progress - 1)] : [1 - progress, progress];
  const shown: string | null = weights[0] === weights[1] ? live : weights[0] > weights[1] ? outgoing : incoming;
  return { live, shown, weights, transition: { kind: first.entry.play!.transition!.kind, progress } };
}
