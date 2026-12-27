import type {
  IAutoMovieCompilerFilm,
  IAutoMovieFilmStack,
} from "@automovie/interface";

import type { ILayerSpan } from "./ILayerSpan";
import type { IRatio } from "./IRatio";
import type { ISpan } from "./ISpan";
import { displayTime } from "./displayTime";
import { layerCover } from "./layerCover";
import { orderTime } from "./orderTime";
import { scaleTime } from "./scaleTime";
import { subtractTime } from "./subtractTime";
import { transitionWeights } from "./transitionWeights";
import { windowArea } from "./windowArea";

/**
 * Name the live and the shown play at one time and weigh every active picture.
 *
 * `active` holds one entry, or consecutive plays that transitions join. Each
 * transition mixes its incoming picture over the mix of all before it, so the
 * outgoing weight scales every weight found so far. Then each clip of `layers`
 * covers its share of everything under it. One with a window does so only there,
 * so it leaves the weights under it and is returned with its window.
 *
 * `weights` and `windows` follow `active` and then `layers`. The weight of a gap is
 * the part of its filler. The play that takes most of the picture, by weight and
 * area, is the shown one.
 */
export function pictureIdentity(active: readonly ISpan[], time: IRatio, left: boolean, layers: readonly ILayerSpan[] = []): {
  live: string | null; shown: string | null; weights: readonly number[];
  windows: readonly (IAutoMovieFilmStack.IWindow | null)[];
  transition: IAutoMovieCompilerFilm.IFrame["transition"];
} {
  let weights: number[] = [1];
  let transition: IAutoMovieCompilerFilm.IFrame["transition"] = null;
  let central: number = 0;
  for (let i: number = 1; i < active.length; ++i) {
    const before: ISpan = active[i - 1]!;
    const span: ISpan = active[i]!;
    const duration: IRatio = subtractTime(before.activeEnd, span.activeStart);
    const progress: number = displayTime(
      scaleTime(subtractTime(time, span.activeStart), {
        n: duration.d,
        d: duration.n,
      }),
    );
    const joint = before.entry.play!.transition!;
    const [outgoing, incoming] = transitionWeights(joint, progress);
    weights =
      [...weights.map((weight: number): number => weight * outgoing), incoming];
    transition =
      active.length === 2 && !layers.length ? { kind: joint.kind, progress } : null;
    const cut: bigint = orderTime(time, before.end);
    if (cut > 0n || (cut === 0n && !left)) central = i;
  }
  const windows: (IAutoMovieFilmStack.IWindow | null)[] = active.map(
    () => null,
  );
  let parts: number[] = weights;
  for (const span of layers) {
    const { cover, window }: ReturnType<typeof layerCover> = layerCover(
      span,
      time,
    );
    const part: number = window ? cover * windowArea(window) : cover;
    parts = [...parts.map((one: number): number => one * (1 - part)), part];
    weights = [
      ...(window
        ? weights
        : weights.map((weight: number): number => weight * (1 - cover))),
      cover,
    ];
    windows.push(window);
  }
  const all: readonly ISpan[] = [...active, ...layers];
  // A clip over a gap is shown, however little it covers.
  let heaviest: number = layers.length && !active[0]!.entry.play ? 1 : central;
  for (const [i, part] of parts.entries())
    if (all[i]!.entry.play && part > parts[heaviest]!) heaviest = i;
  function name(i: number): string | null {
    const { entry } = all[i]!;
    return entry.play ? entry.entryId : null;
  }
  return {
    live: name(central),
    shown: name(heaviest),
    weights,
    windows,
    transition,
  };
}
