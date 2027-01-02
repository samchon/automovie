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
  const activeCount: number = active.length;
  if (activeCount === 1 && layers.length === 0) {
    const { entry } = active[0]!;
    const id = entry.play ? entry.entryId : null;
    return { live: id, shown: id, weights: [1], windows: [null], transition: null };
  }
  const totalCount: number = activeCount + layers.length;
  const weights: number[] = new Array<number>(totalCount);
  weights[0] = 1;
  let transition: IAutoMovieCompilerFilm.IFrame["transition"] = null;
  let central: number = 0;
  for (let i: number = 1; i < activeCount; ++i) {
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
    if (outgoing !== 1) {
      for (let j: number = 0; j < i; ++j)
        weights[j] = weights[j]! * outgoing;
    }
    weights[i] = incoming;
    transition =
      activeCount === 2 && !layers.length ? { kind: joint.kind, progress } : null;
    const cut: bigint = orderTime(time, before.end);
    if (cut > 0n || (cut === 0n && !left)) central = i;
  }
  const windows: (IAutoMovieFilmStack.IWindow | null)[] = new Array<
    IAutoMovieFilmStack.IWindow | null
  >(totalCount);
  for (let i: number = 0; i < activeCount; ++i) windows[i] = null;
  let parts: number[] = weights;
  let hasWindow: boolean = false;
  const layerCovers: number[] = new Array<number>(layers.length);
  let layerParts: number[] = layerCovers;
  for (let l: number = 0; l < layers.length; ++l) {
    const slot: number = activeCount + l;
    const layer: ILayerSpan = layers[l]!;
    const { cover, window }: ReturnType<typeof layerCover> = layerCover(
      layer,
      time,
    );
    layerCovers[l] = cover;
    windows[slot] = window;
    weights[slot] = cover;
    if (window !== null) {
      const part: number = cover * windowArea(window);
      if (!hasWindow) {
        hasWindow = true;
        parts = weights.slice();
        layerParts = layerCovers.slice();
      }
      layerParts[l] = part;
      parts[slot] = part;
    } else if (hasWindow) {
      layerParts[l] = cover;
      parts[slot] = cover;
    }
  }
  const activeInitial: number[] | null =
    layers.length >= 2 ? weights.slice(0, activeCount) : null;
  // Backward suffix scaling computes O(A + L) layer weights and area parts
  // in a single reverse pass instead of O(L^2) per-layer prefix rescaling.
  let weightSuffix: number = 1;
  let partSuffix: number = 1;
  for (let l: number = layers.length - 1; l >= 0; --l) {
    const slot: number = activeCount + l;
    if (weightSuffix !== 1) weights[slot] = weights[slot]! * weightSuffix;
    if (windows[slot] === null) weightSuffix *= 1 - layerCovers[l]!;
    if (hasWindow) {
      if (partSuffix !== 1) parts[slot] = parts[slot]! * partSuffix;
      partSuffix *= 1 - layerParts[l]!;
    }
  }
  if (weightSuffix !== 1) {
    for (let i: number = 0; i < activeCount; ++i)
      weights[i] = weights[i]! * weightSuffix;
  }
  if (hasWindow && partSuffix !== 1) {
    for (let i: number = 0; i < activeCount; ++i)
      parts[i] = parts[i]! * partSuffix;
  }
  function spanAt(i: number): ISpan {
    return i < activeCount ? active[i]! : layers[i - activeCount]!;
  }
  // A clip over a gap is shown, however little it covers.
  let heaviest: number = layers.length && !active[0]!.entry.play ? 1 : central;
  for (let i: number = 0; i < totalCount; ++i)
    if (parts[i]! > parts[heaviest]! && spanAt(i).entry.play) heaviest = i;
  // Reversing multiplication order can shift a product by O(L * eps). When any
  // competing playable entry lies within the reversal rounding margin of the
  // leader, resolve the discrete winner in exact forward layer order.
  if (activeInitial !== null) {
    const relTol: number = (4 * layers.length + 4) * Number.EPSILON;
    const leader: number = parts[heaviest]!;
    let ambiguous: boolean = relTol >= 0.25;
    if (!ambiguous) {
      const floor: number = leader * (1 - relTol);
      for (let i: number = 0; i < totalCount; ++i) {
        if (i === heaviest || (leader !== 0 && parts[i]! < floor)) continue;
        if (spanAt(i).entry.play) {
          ambiguous = true;
          break;
        }
      }
    }
    if (ambiguous) {
      const exactParts: number[] = new Array<number>(totalCount);
      for (let i: number = 0; i < activeCount; ++i)
        exactParts[i] = activeInitial[i]!;
      for (let l: number = 0; l < layers.length; ++l) {
        const part: number = layerParts[l]!;
        const keep: number = 1 - part;
        const slot: number = activeCount + l;
        for (let j: number = 0; j < slot; ++j)
          exactParts[j] = exactParts[j]! * keep;
        exactParts[slot] = part;
      }
      heaviest = layers.length && !active[0]!.entry.play ? 1 : central;
      for (let i: number = 0; i < totalCount; ++i)
        if (exactParts[i]! > exactParts[heaviest]! && spanAt(i).entry.play)
          heaviest = i;
    }
  }
  function name(i: number): string | null {
    const { entry } = spanAt(i);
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
