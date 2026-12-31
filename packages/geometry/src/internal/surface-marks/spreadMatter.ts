import type { IAutoMovieVector3 } from "@automovie/interface";

import { ceilLog2Binary64, powBinary64 } from "../binary64/binary64Operations";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { distance } from "../vectors/vector3/distance";

interface IProps {
  /** Rise over run at the repose. `Infinity` where the matter sticks. */
  readonly slope: number;

  /** The round place of each patch, or `null` for one that has no rim. */
  readonly patches: readonly (IRound | null)[];

  readonly lays: readonly ITrack[];
}

interface IRound {
  readonly place: IAutoMovieVector3;
  readonly radius: number;
}

/** Matter that lands along one track, cubic metres at each place. */
interface ITrack {
  readonly places: readonly (IAutoMovieVector3 | null)[];
  readonly volumes: readonly number[];
  readonly radius: number;
}

interface ISpread {
  /** Slope at the rim of each patch. */
  readonly rims: readonly number[];

  /** Radius of the caps of each track, metres. */
  readonly radii: readonly number[];
}

/** One round patch, or the matter that lands at one place. */
interface IHeap {
  /** Index among the patches and then the tracks. */
  readonly owner: number;
  readonly place: IAutoMovieVector3;

  /** Cubic metres, 0 for a patch. */
  volume: number;
}

/**
 * Find how steep each round patch may rise and how wide each track lies, so that what they add up to is
 * nowhere steeper than the repose.
 *
 * A cap with the depth `peak * (1 - r^2 / R^2)` holds `peak * PI * R^2 / 2` and is steepest at its rim, with
 * the slope `4 * volume / (PI * R^3)`. A patch is steepest along its rim too. Two heaps are neighbours unless
 * their middles are seen more than 120 degrees apart from every point that both reach. The slopes of all
 * heaps at one point then add up to no more than the steepest slopes of one heap and its neighbours:
 *
 * - The parts of two strangers along one direction add up to at most 1, and no three heaps are strangers.
 * - Of the heaps that rise along the common slope, let the one that points along it best do so by the part
 *   `m`. Its neighbours have parts of at most `m`. Its strangers have parts of at most `1 - m` and are
 *   neighbours of one another. So both groups together stay within the steepest neighbourhood.
 *
 * Every neighbourhood therefore shares the repose evenly between its patches and all that lands there. A
 * patch keeps its depth and takes the smallest share that it gets. A track keeps its volume and gets wider.
 * Wider caps have more neighbours, so this repeats until none has to widen. The neighbours only increase
 * and are finitely many, so it ends.
 */
export function spreadMatter({ slope, patches, lays }: IProps): ISpread {
  const radii: number[] = [
    ...patches.map((patch) => patch?.radius ?? 0),
    ...lays.map(({ radius }) => radius),
  ];
  const parts: number[] = patches.map(() => 1);
  const heaps: readonly IHeap[] = slope === Infinity ? [] : listHeaps(patches, lays);
  for (let settled: boolean = heaps.length === 0; !settled; ) {
    settled = true;
    parts.fill(1);
    const floors: number[] = radii.slice();
    for (const near of listNeighbourhoods(heaps, radii)) {
      let volume: number = 0;
      let steep: number = 0;
      let count: number = 0;
      for (const heap of near) {
        const radius: number = radii[heap.owner]!;
        if (heap.volume === 0) ++count;
        volume += heap.volume;
        if (heap.volume > 0) steep += heap.volume / (radius * radius * radius);
      }
      const share: number = count + (volume > 0 ? 1 : 0);
      const steepest: number = slope / share;
      const floor: number = (4 * steep) / Math.PI > steepest
        ? powBinary64((4 * volume) / (Math.PI * steepest), 1 / 3)
        : 0;
      for (const { owner } of near)
        if (owner < patches.length) parts[owner] = Math.max(parts[owner]!, share);
        else floors[owner] = Math.max(floors[owner]!, floor);
    }
    for (let owner: number = patches.length; owner < radii.length; ++owner) {
      if (floors[owner]! <= radii[owner]!) continue;
      radii[owner] = floors[owner]!;
      settled = false;
    }
  }
  return {
    rims: parts.map((part) => slope / part),
    radii: radii.slice(patches.length),
  };
}

function listHeaps(
  patches: IProps["patches"],
  lays: readonly ITrack[],
): readonly IHeap[] {
  const heaps: IHeap[] = [];
  for (const [owner, patch] of patches.entries())
    if (patch) heaps.push({ owner, place: patch.place, volume: 0 });
  for (const [i, { places, volumes }] of lays.entries()) {
    let last: IHeap | undefined;
    for (const [row, place] of places.entries()) {
      // A row past the last volume lays nothing.
      const volume: number = volumes[row] ?? 0;
      if (!place || volume <= 0) continue;
      // Matter that keeps landing at one place is one heap.
      if (
        last !== undefined && last.place.x === place.x &&
        last.place.y === place.y && last.place.z === place.z
      )
        last.volume += volume;
      else {
        last = { owner: patches.length + i, place, volume };
        heaps.push(last);
      }
    }
  }
  return heaps;
}

/** The neighbours of each heap with itself, or all heaps once if they are all neighbours. */
function* listNeighbourhoods(
  heaps: readonly IHeap[],
  radii: readonly number[],
): Generator<readonly IHeap[], undefined, undefined> {
  const least: { x: number; y: number; z: number } = { x: Infinity, y: Infinity, z: Infinity };
  const most: { x: number; y: number; z: number } = { x: -Infinity, y: -Infinity, z: -Infinity };
  let narrow: number = Infinity;
  let wide: number = 0;
  for (const { owner, place } of heaps) {
    narrow = Math.min(narrow, radii[owner]!);
    wide = Math.max(wide, radii[owner]!);
    for (const axis of ["x", "y", "z"] as const) {
      least[axis] = Math.min(least[axis], place[axis]);
      most[axis] = Math.max(most[axis], place[axis]);
    }
  }
  if (distance(least, most) <= reachOf(narrow, narrow)) {
    yield heaps;
    return undefined;
  }
  function areNear(a: IHeap, b: IHeap): boolean {
    return distance(a.place, b.place) <= reachOf(radii[a.owner]!, radii[b.owner]!);
  }

  // One neighbourhood needs 27 bucket lookups. Below that count the
  // direct scan is smaller. Power-of-two cells preserve the floor, including
  // near integer boundaries. A large cell ordinal may alias its neighbours.
  const reach: number = reachOf(wide, wide);
  const power: number = reach > 0 ? ceilLog2Binary64(reach) : 1024;
  const width: number = power > 1023 ? Infinity : powerOfTwo(Math.max(-1022, power));
  const direct: boolean = heaps.length <= 27 || width === Infinity ||
    heaps.some(({ place: { x, y, z } }) =>
      Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) / width >= Number.MAX_SAFE_INTEGER);
  if (direct) {
    for (const middle of heaps) yield heaps.filter((heap) => areNear(heap, middle));
    return undefined;
  }
  const cells: Map<string, IHeap[]> = new Map();
  for (const heap of heaps) {
    const { x, y, z }: IAutoMovieVector3 = heap.place;
    const key: string = `${cell(x)},${cell(y)},${cell(z)}`;
    const bucket: IHeap[] | undefined = cells.get(key);
    if (bucket !== undefined) bucket.push(heap);
    else cells.set(key, [heap]);
  }
  for (const middle of heaps) {
    const cx: number = cell(middle.place.x);
    const cy: number = cell(middle.place.y);
    const cz: number = cell(middle.place.z);
    const near: IHeap[] = [];
    for (let dx: number = -1; dx <= 1; ++dx)
      for (let dy: number = -1; dy <= 1; ++dy)
        for (let dz: number = -1; dz <= 1; ++dz)
          for (const heap of cells.get(`${cx + dx},${cy + dy},${cz + dz}`) ?? [])
            if (areNear(heap, middle)) near.push(heap);
    yield near;
  }
  return undefined;

  function cell(value: number): number {
    const scaled: number = value / width;
    return scaled === 0 && value < 0 ? -1 : Math.floor(scaled);
  }
}

/**
 * The distance beyond which every point that two round heaps both reach sees their middles more than 120
 * degrees apart. By the law of cosines it is the root of `a^2 + b^2 + a * b`.
 */
function reachOf(a: number, b: number): number {
  const wide: number = Math.max(a, b);
  if (wide === 0 || wide === Infinity) return wide;
  const ratio: number = Math.min(a, b) / wide;
  return wide * Math.sqrt(1 + ratio * (1 + ratio));
}
