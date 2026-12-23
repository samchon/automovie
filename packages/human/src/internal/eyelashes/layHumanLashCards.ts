import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairCard } from "../scalp-hair/IHumanHairCard";

/**
 * Lay bent cards in rows along one lid.
 *
 * Neighbours along the margin share a stretch of it. In each stretch the lashes
 * are sorted by their lean and every row takes the next ones, so a card is flat
 * across and its lashes lie close to it. A card follows its longest lash, and
 * its width runs along the margin. Its straight edges enclose the lashes, which
 * keeps one from folding.
 *
 * @param way Lashes at rest, medial to lateral, root first, metres.
 * @param points Points of each lash.
 * @param first Index of the lid's first lash.
 * @param count Lashes of the lid.
 * @param away Direction away from the fissure, 1 up and -1 down.
 */
export function layHumanLashCards(
  way: Float64Array,
  points: number,
  first: number,
  count: number,
  away: number,
): IHumanHairCard[] {
  const read = (lash: number, k: number): AutoMovieVector3Tuple => {
    const at: number = 3 * (points * lash + k);
    return [way[at]!, way[at + 1]!, way[at + 2]!];
  };
  const stretches: number = Math.max(1, Math.round(count / (ROWS * MEMBERS)));
  const cards: IHumanHairCard[] = [];
  for (let stretch: number = 0; stretch < stretches; ++stretch) {
    const from: number = first + Math.round(stretch * count / stretches);
    const to: number = first + Math.round((stretch + 1) * count / stretches);
    const start: AutoMovieVector3Tuple = read(Math.max(first, from - 1), 0);
    const end: AutoMovieVector3Tuple = read(Math.min(first + count - 1, to), 0);
    const margin: AutoMovieVector3Tuple = unit(sub(end, start));
    const lean = (lash: number): number => {
      const [x, y, z]: AutoMovieVector3Tuple = unit(sub(read(lash, points - 1), read(lash, 0)));
      return Math.atan2(away * y, Math.hypot(x, z));
    };
    const order: number[] = Array.from({ length: to - from }, (_: unknown, i: number): number => from + i)
      .sort((a: number, b: number): number => lean(a) - lean(b) || a - b);
    const rows: number = Math.min(ROWS, order.length);
    for (let row: number = 0; row < rows; ++row)
      cards.push(lay(
        order.slice(Math.round(row * order.length / rows), Math.round((row + 1) * order.length / rows)), margin,
      ));
  }
  return cards;

  function lay(members: readonly number[], margin: AutoMovieVector3Tuple): IHumanHairCard {
    const lengths: number[] = members.map((lash: number): number => measure(lash).at(-1)!);
    const length: number = Math.max(...lengths);
    const leader: number = members[lengths.indexOf(length)]!;
    const arcs: number[] = measure(leader);
    const along: Float64Array = Float64Array.from(arcs, (arc: number): number => arc / length);
    const frames: IFrame[] = arcs.map((_: number, k: number): IFrame => {
      const down: AutoMovieVector3Tuple = unit(sub(read(leader, Math.min(points - 1, k + 1)), read(leader, Math.max(0, k - 1))));
      const slope: number = dot(margin, down);
      const across: AutoMovieVector3Tuple = unit([
        margin[0] - slope * down[0], margin[1] - slope * down[1], margin[2] - slope * down[2],
      ]);
      return { middle: read(leader, k), across, out: cross(across, down) };
    });
    // Each lash beside and over the leader at the same way from the root.
    const paths: Float64Array = new Float64Array(3 * points * members.length);
    members.forEach((lash: number, m: number): void => {
      measure(lash).forEach((arc: number, k: number): void => {
        const place: number = arc / length;
        let row: number = 1;
        while (row < points - 1 && along[row]! < place) ++row;
        const t: number = Math.min(1, (place - along[row - 1]!) / (along[row]! - along[row - 1]!));
        const mix = (field: "middle" | "across" | "out"): AutoMovieVector3Tuple => {
          const [a, b]: AutoMovieVector3Tuple[] = [frames[row - 1]![field], frames[row]![field]];
          return [a![0] + t * (b![0] - a![0]), a![1] + t * (b![1] - a![1]), a![2] + t * (b![2] - a![2])];
        };
        const offset: AutoMovieVector3Tuple = sub(read(lash, k), mix("middle"));
        paths.set([dot(offset, mix("across")), place, dot(offset, mix("out"))], 3 * (points * m + k));
      });
    });
    // Straight edges from the outermost roots that leave no lash outside.
    let left: number = Infinity;
    let right: number = -Infinity;
    for (let at: number = 0; at < paths.length; at += 3 * points) {
      left = Math.min(left, paths[at]! - PAD);
      right = Math.max(right, paths[at]! + PAD);
    }
    let leftward: number = 0;
    let rightward: number = 0;
    for (let at: number = 0; at < paths.length; at += 3) {
      const place: number = paths[at + 1]!;
      if (place === 0) continue;
      leftward = Math.min(leftward, (paths[at]! - PAD - left) / place);
      rightward = Math.max(rightward, (paths[at]! + PAD - right) / place);
    }
    // The card passes between its lashes, at the roots as at the tips.
    const [root, tip]: ILine[] = [0, points - 1].map((k: number): ILine =>
      fit(members.map((_: number, m: number): number => 3 * (points * m + k))));

    /** Line across the card that the lashes lie nearest to. */
    function fit(ends: readonly number[]): ILine {
      const x: number = ends.reduce((sum: number, at: number): number => sum + paths[at]!, 0) / ends.length;
      const y: number = ends.reduce((sum: number, at: number): number => sum + paths[at + 2]!, 0) / ends.length;
      let xx: number = ends.length * SPREAD * SPREAD;
      let xy: number = 0;
      for (const at of ends) {
        xx += (paths[at]! - x) ** 2;
        xy += (paths[at]! - x) * (paths[at + 2]! - y);
      }
      return { base: y - xy / xx * x, slope: xy / xx };
    }
    const rails: Float64Array = new Float64Array(9 * points);
    frames.forEach(({ middle, across, out }: IFrame, k: number): void => {
      const low: number = left + leftward * along[k]!;
      const high: number = right + rightward * along[k]!;
      [low, (low + high) / 2, high].forEach((x: number, column: number): void => {
        const rooted: number = root!.base + root!.slope * x;
        const over: number = rooted + (tip!.base + tip!.slope * x - rooted) * along[k]!;
        for (let axis: number = 0; axis < 3; ++axis)
          rails[9 * k + 3 * column + axis] = middle[axis]! + x * across[axis]! + over * out[axis]!;
      });
    });
    for (let at: number = 0; at < paths.length; at += 3) {
      const low: number = left + leftward * paths[at + 1]!;
      const high: number = right + rightward * paths[at + 1]!;
      paths[at] = (2 * paths[at]! - low - high) / (high - low);
    }
    return {
      group: { members, leader },
      columns: 3,
      rails,
      along,
      rows: arcs.map((_: number, k: number): number => k),
      paths,
      length,
      width: right + rightward - left - leftward,
    };
  }

  /** Way from the root to every point of a lash, metres. */
  function measure(lash: number): number[] {
    const arcs: number[] = [0];
    for (let k: number = 1; k < points; ++k)
      arcs.push(arcs[k - 1]! + Math.hypot(...sub(read(lash, k), read(lash, k - 1))));
    return arcs;
  }
}

/** Height of a card over its longest lash, metres, by the place across it. */
interface ILine {
  readonly base: number;
  readonly slope: number;
}

/** Axes of a card at one point of its longest lash. */
interface IFrame {
  readonly middle: AutoMovieVector3Tuple;
  readonly across: AutoMovieVector3Tuple;
  readonly out: AutoMovieVector3Tuple;
}

function sub(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function dot(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function unit(a: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  const size: number = Math.hypot(...a) || 1;
  return [a[0] / size, a[1] / size, a[2] / size];
}

/** Cards behind one another on each stretch of a lid. */
const ROWS: number = 3;

/** Lashes of a card. Four hairs for the root of their number, as on the scalp. */
const MEMBERS: number = 4;

/** Spread of the roots over the depth of a lid, which tilts no card, metres. */
const SPREAD: number = 0.0004;

/** Free space beside the outermost lash, about one radius over it, metres. */
const PAD: number = 0.0001;
