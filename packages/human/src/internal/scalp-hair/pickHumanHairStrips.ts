import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_HAIR_STRIP_COLUMNS } from "./HUMAN_HAIR_STRIP_COLUMNS";
import type { IHumanHairBed } from "./IHumanHairBed";
import type { IHumanHairShade } from "./IHumanHairShade";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import type { IHumanHairStrip } from "./IHumanHairStrip";
import { fitHumanHairStrip } from "./fitHumanHairStrip";

/**
 * Lay cards along the hairs that cover the most that no card covers yet.
 *
 * The lining comes first, then the base, the body and the breakup, each within a
 * share of the triangles. A hair scores by the cells on its way, and a cell counts
 * for less with every card there, most with one of the same layer. So the cards
 * spread over the head before a second one lies on any lock.
 *
 * @reference any-hair native/src/card_geometry.cpp at 9279ff13 (Apache-2.0), `Coverage`,
 *   `cluster` and `consume` in `fit_cards`, ported: the cell of 10 mm, the weights, the
 *   shares of 30 percent for the lining and 35 and 45 of the rest, two cards at most
 *   with one root and middle, and what is left over given on. It reads the layer from
 *   the kind of a curve, and here the innermost 35 of a lock's hairs in a hundred carry
 *   its base and the outermost 20 its breakup.
 *
 * @param bed Hair, skin and neighbours.
 * @param hairs Hairs that cards may follow.
 * @param sky Share of the sky's light at every point, which grows outward.
 * @returns Cards from the scalp outward.
 */
export function pickHumanHairStrips(
  bed: IHumanHairBed, hairs: readonly number[], sky: IHumanHairShade["sky"],
): IHumanHairStrip[] {
  const { points, positions }: IHumanHairStrands = bed.strands;
  const cells: Map<string, number[]> = new Map();
  const layers: readonly (readonly number[])[] = sort();
  const ways: Map<number, readonly (readonly number[])[]> = new Map();
  const out: IHumanHairStrip[][] = [[], [], [], []];
  const doubled: Map<string, number> = new Map();

  const rest: number = 0.7 * LIMIT + spend(0, hairs, 0.3 * LIMIT);
  cells.clear();
  ways.clear();
  let spare: number = spend(1, layers[0]!, 0.35 * rest);
  spare += spend(2, layers[1]!, 0.45 * rest);
  spare += spend(3, layers[2]!, 0.2 * rest);
  for (const layer of [2, 1, 3])
    spare =
    spend(layer, layers[layer - 1]!, spare);
  return out.flat();

  /** Hairs of every lock from the inside outward, dealt to the three layers. */
  function sort(): readonly (readonly number[])[] {
    const members: Map<number, { readonly hair: number; readonly light: number }[]> = new Map();
    for (const hair of hairs) {
      let light: number = 0;
      for (let k: number = 0; k < points; ++k) light += sky[points * hair + k]!;
      const own: { hair: number; light: number }[] | undefined = members.get(
        bed.locks.of[hair]!,
      );
      if (own === undefined)
        members.set(bed.locks.of[hair]!, [{ hair, light }]);
      else own.push({ hair, light });
    }
    const dealt: number[][] = [[], [], []];
    for (const own of members.values())
      own.sort((a, b): number => a.light - b.light).forEach((
        { hair },
        i: number,
      ): void => {
        const rank: number = (i + 0.5) / own.length;
        dealt[rank < 0.35 ? 0 : rank < 0.8 ? 1 : 2]!.push(hair);
      });
    return dealt;
  }

  /** Lay cards of one layer and return the triangles that are left. */
  function spend(
    layer: number,
    among: readonly number[],
    budget: number,
  ): number {
    let left: number = Math.floor(budget);
    const heap: IEntry[] = [];
    for (const hair of among) push(heap, { hair, score: rate(hair, layer) });
    while (left >= LEAST && heap.length > 0) {
      const { hair }: IEntry = pop(heap);
      const score: number = rate(hair, layer);
      // The scores only fall, so one that still leads is the best there is.
      if (heap.length > 0 && score < heap[0]!.score) {
        push(heap, { hair, score });
        continue;
      }
      if (score < (layer === 0 ? TWICE : 0)) break;
      const strip: IHumanHairStrip | null = fitHumanHairStrip(
        bed,
        hair,
        layer,
        left,
      );
      if (strip === null) continue;
      const middle: number = 3 *
        HUMAN_HAIR_STRIP_COLUMNS *
        Math.floor(strip.rows / 2);
      const place: string = [layer, ...[0, 1, 2, middle, middle + 1, middle + 2].map((
        at: number,
      ): number =>
        Math.floor((strip.positions[at]! + strip.positions[at + 3 * (HUMAN_HAIR_STRIP_COLUMNS - 1)]!) / 2 / CLOSE))].join();
      const count: number = doubled.get(place) ?? 0;
      if (count >= 2) continue;
      doubled.set(place, count + 1);
      out[layer]!.push(strip);
      left -= 2 * (HUMAN_HAIR_STRIP_COLUMNS - 1) * (strip.rows - 1);
      const seen: Set<number[]> = new Set();
      for (let at: number = 0; at < strip.positions.length; at += 3)
        seen.add(cell([strip.positions[at]!, strip.positions[at + 1]!, strip.positions[at + 2]!]));
      for (const hits of seen) {
        ++hits[layer]!;
        ++hits[ALL]!;
      }
    }
    return left;
  }

  function rate(hair: number, layer: number): number {
    let way: readonly (readonly number[])[] | undefined = ways.get(hair);
    if (way === undefined) {
      // The lining covers only the beginning of a hair.
      const last: number = layer === 0 ? measure(hair) : points - 1;
      way = [...new Set(Array.from({ length: 9 }, (
        _: unknown,
        i: number,
      ): number[] => {
        const at: number = 3 * (points * hair + Math.round(i * last / 8));
        return cell([positions[at]!, positions[at + 1]!, positions[at + 2]!]);
      }))];
      ways.set(hair, way);
    }
    const fresh: number = way.reduce((
      sum: number,
      hits: readonly number[],
    ): number =>
      sum + 1 / (1 + 0.62 * hits[ALL]! + 1.7 * hits[layer]!), 0);
    return fresh / Math.sqrt(way.length + 2);
  }

  /** Last point of a hair within the reach of the lining. */
  function measure(hair: number): number {
    let arc: number = 0;
    for (let k: number = 1; k < points; ++k) {
      const at: number = 3 * (points * hair + k);
      arc += Math.hypot(
        positions[at]! - positions[at - 3]!, positions[at + 1]! - positions[at - 2]!, positions[at + 2]! - positions[at - 1]!,
      );
      if (arc > 0.045) return k;
    }
    return points - 1;
  }

  function cell(place: AutoMovieVector3Tuple): number[] {
    const key: string = place.map((value: number): number => Math.floor(value / CELL)).join();
    let hits: number[] | undefined = cells.get(key);
    if (hits === undefined) {
      hits = [0, 0, 0, 0, 0];
      cells.set(key, hits);
    }
    return hits;
  }
}

/** A hair in the order of what a card on it would add. */
interface IEntry {
  readonly hair: number;
  readonly score: number;
}

function push(heap: IEntry[], entry: IEntry): void {
  let at: number = heap.length;
  heap.push(entry);
  while (at > 0) {
    const above: number = (at - 1) >> 1;
    if (heap[above]!.score >= entry.score) break;
    heap[at] = heap[above]!;
    at = above;
  }
  heap[at] = entry;
}

function pop(heap: IEntry[]): IEntry {
  const top: IEntry = heap[0]!;
  const last: IEntry = heap.pop()!;
  if (heap.length === 0) return top;
  let at: number = 0;
  while (2 * at + 1 < heap.length) {
    let below: number = 2 * at + 1;
    if (below + 1 < heap.length && heap[below +
      1]!.score > heap[below]!.score)
      ++below;
    if (heap[below]!.score <= last.score) break;
    heap[at] = heap[below]!;
    at = below;
  }
  heap[at] = last;
  return top;
}

/** Triangles of all cards, the most that card hair of short straight styles takes elsewhere. */
const LIMIT: number = 60_000;

/** Triangles of the shortest card. */
const LEAST: number = 6 * (HUMAN_HAIR_STRIP_COLUMNS - 1);

/** Edge of a cell of cover at the finest level of the source, metres. */
const CELL: number = 0.010;

/** Edge of a cell that holds the roots of at most two cards, metres. */
const CLOSE: number = 0.0034;

/** Place of the count of all layers. */
const ALL: number = 4;

/** Score of a hair of four cells that two cards of the lining cover already. */
const TWICE: number = 4 / (1 + 2 * (0.62 + 1.7)) / Math.sqrt(6);
