import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_HAIRLINE_SOFTNESS } from "./HUMAN_HAIRLINE_SOFTNESS";
import { HUMAN_HAIR_FULL_COVER } from "./HUMAN_HAIR_FULL_COVER";
import type { IHumanHairChart } from "./IHumanHairChart";
import type { IHumanHairRandom } from "./IHumanHairRandom";
import type { IHumanHairRoots } from "./IHumanHairRoots";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import type { IHumanPickedHairRoots } from "./IHumanPickedHairRoots";
import { blurHumanHairField } from "./blurHumanHairField";
import { chartHumanHairCover } from "./chartHumanHairCover";
import { createHumanHairRandom } from "./createHumanHairRandom";
import { pickHumanHairRoots } from "./pickHumanHairRoots";

/**
 * Grow a cut that leaves no scalp bare between its hairs.
 *
 * Hair combed away from a part or a hairline lies over the scalp only once
 * enough of it has been rooted on the way. At two hairs per square millimetre
 * that takes a centimetre, and the scalp shows as a strip as wide.
 *
 * The first 65 of 100 hairs form the surface. Their cover is
 * measured on a chart of the scalp. The others are rooted with a chance in
 * proportion to what is missing. Here a hair of the surface shows each way that
 * another could take, and a way is chosen by the missing cover that it would
 * fill. So a sheet that is thin far below its roots, as in front of an ear,
 * fills from the roots that lead there. A hairline stays soft, so a root near it
 * is followed as seldom as the scalp there is to be covered. The cover is
 * measured again after each sixteenth of them.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): a surface of 65 of 100 hairs
 *   whose measured cover places the others. The ways and the repeated measure are ours
 *
 * @param roots Follicles of the whole scalp.
 * @param count Hairs that a full head would draw. Thin hair draws fewer.
 * @param shown Share of a follicle's place that shows, from zero to one.
 * @param centre Middle of the head, figure metres.
 * @param part Share of a full head that the follicles are, one or less. Thin
 *   hair is filled as that head would be, with this share of its added hairs.
 * @param grow Grows the hairs of the given follicles. A hair keeps its way when
 *   more follicles follow it.
 */
export function fillHumanHair(
  roots: IHumanHairRoots,
  count: number,
  shown: (root: number) => number,
  centre: AutoMovieVector3Tuple,
  part: number,
  grow: (
    roots: IHumanPickedHairRoots,
    prior?: IHumanHairStrands,
  ) => IHumanHairStrands,
): IHumanHairStrands {
  const surfaced: number = Math.ceil(SURFACE * count);
  const main: number = Math.min(roots.count, surfaced);
  const first: IHumanPickedHairRoots = pickHumanHairRoots(roots, main, shown);
  const surface: IHumanHairStrands = grow(first);
  const extra: number = Math.round(part * (count - surfaced));
  if (extra === 0 || main === 0) return surface;
  const { points, positions, radii }: IHumanHairStrands = surface;
  const chart: IHumanHairChart = chartHumanHairCover(centre);
  const cover: Float32Array = chart.field();
  // Cells under every hair of the surface and what a single real hair there covers of them.
  const cells: number[] = [];
  const shares: number[] = [];
  const starts: Uint32Array = new Uint32Array(main + 1);
  for (let hair: number = 0; hair < main; ++hair) {
    const stand: number = first.stands[hair]!;
    chart.walk(
      positions,
      points,
      hair,
      (cell: number, across: number, point: number): void => {
        const share: number = 2 * across * radii[point]! / stand;
        cells.push(cell);
        shares.push(share);
        cover[cell]! += stand * share / part;
      },
    );
    starts[hair + 1] = cells.length;
  }

  // Scalp inside the hairline, and whatever the sheet covers beside it.
  const scalp: Float32Array = chart.field();
  for (let i: number = 0; i < roots.count; ++i) {
    const at: number = chart.locate(
      roots.positions[3 * i]!,
      roots.positions[3 * i + 1]!,
      roots.positions[3 * i + 2]!,
    );
    scalp[at] =
      Math.max(scalp[at]!, AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, HUMAN_HAIRLINE_SOFTNESS, roots.edges[i]!));
  }
  const inside: Float32Array = blurHumanHairField(scalp, chart.width, 2);
  const wide: Float32Array = blurHumanHairField(cover, chart.width, 10);
  const demand: Float32Array = inside.map(
    (share: number, cell: number): number =>
      Math.min(HUMAN_HAIR_FULL_COVER, Math.max(1.6 * HUMAN_HAIR_FULL_COVER * share, wide[cell]!)),
  );

  const random: IHumanHairRandom = createHumanHairRandom(FILL);
  const chosen: Uint32Array = new Uint32Array(extra);
  const weights: Float64Array = new Float64Array(extra);
  const ladder: Float64Array = new Float64Array(main);
  let at: number = 0;
  for (let round: number = 1; round <= ROUNDS && at < extra; ++round) {
    const end: number = Math.round(extra * round / ROUNDS);
    if (end === at) continue;
    const smooth: Float32Array = blurHumanHairField(cover, chart.width, 1);
    let missing: number = 0;
    for (let cell: number = 0; cell < demand.length; ++cell)
      missing += Math.max(0, demand[cell]! - smooth[cell]!);
    let total: number = 0;
    let filled: number = 0;
    for (let hair: number = 0; hair < main; ++hair) {
      const inner: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, HUMAN_HAIRLINE_SOFTNESS, first.edges[hair]!);
      let gain: number = 0;
      let useful: number = 0;
      for (let i: number = starts[hair]!; i < starts[hair + 1]!; ++i) {
        const open: number = Math.max(
          0,
          demand[cells[i]!]! - smooth[cells[i]!]!,
        );
        gain += shares[i]! * open;
        useful += shares[i]! * Math.min(1, open);
      }
      total += inner * gain;
      filled += inner * gain * useful;
      ladder[hair] = total;
    }
    // A cut that is full already needs no more hairs.
    if (total === 0) break;
    // The hairs still to come are as wide as closes what is left, if all fill as much as these.
    const weight: number = Math.min(
      WIDEST,
      Math.max(1, part * missing * total / (filled * (extra - at))),
    );
    for (; at < end; ++at) {
      const hair: number = find(ladder, total * random.next());
      chosen[at] = hair;
      weights[at] = weight;
      for (let i: number = starts[hair]!; i < starts[hair +
        1]!; ++i)
        cover[cells[i]!]! += weight * shares[i]! / part;
    }
  }
  if (at === 0) return surface;
  return grow(
    join(first, chosen.subarray(0, at), weights.subarray(0, at), random),
    surface,
  );
}

/** Index of the first rung over a value. */
function find(ladder: Float64Array, value: number): number {
  let low: number = 0;
  let high: number = ladder.length - 1;
  while (low < high) {
    const middle: number = (low + high) >> 1;
    if (value < ladder[middle]!) high = middle;
    else low = middle + 1;
  }
  return low;
}

/** Follicles of the surface, then an added one beside each chosen one. */
function join(
  first: IHumanPickedHairRoots,
  chosen: Uint32Array,
  weights: Float64Array,
  random: IHumanHairRandom,
): IHumanPickedHairRoots {
  const count: number = first.count + chosen.length;
  const positions: Float64Array = new Float64Array(3 * count);
  const normals: Float64Array = new Float64Array(3 * count);
  const edges: Float64Array = new Float64Array(count);
  const keys: Uint32Array = new Uint32Array(count);
  const stands: Float64Array = new Float64Array(count);
  positions.set(first.positions);
  normals.set(first.normals);
  edges.set(first.edges);
  keys.set(first.keys);
  stands.set(first.stands);
  stands.set(weights, first.count);
  chosen.forEach((from: number, i: number): void => {
    const to: number = first.count + i;
    const normal: Float64Array = first.normals.subarray(3 * from, 3 * from + 3);
    const step: number[] = [random.signed(), random.signed(), random.signed()];
    const out: number = step[0]! * normal[0]! + step[1]! * normal[1]! + step[2]! * normal[2]!;
    for (let axis: number = 0; axis < 3; ++axis) {
      normals[3 * to + axis] = normal[axis]!;
      positions[3 * to + axis] = first.positions[3 * from + axis]! + APART * (step[axis]! - out * normal[axis]!);
    }
    edges[to] = first.edges[from]!;
    keys[to] = random.key();
  });
  return { count, positions, normals, edges, keys, stands };
}

/** Share of the hairs that form the surface, `surfaceCount` of the source. */
const SURFACE: number = 0.65;

/** Distance of an added root from the one it stands beside, under two follicles, metres. */
const APART: number = 0.001;

/** Most hairs that an added one stands for, those that a card draws of one. */
const WIDEST: number = 4;

/** Times that the cover is measured. */
const ROUNDS: number = 16;

/** Opens the fill apart from the growth. */
const FILL: number = 0x51a7d3e9;
