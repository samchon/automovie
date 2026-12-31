import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedBody,
} from "@automovie/interface";

import { linkChain } from "./linkChain";

/** The way between two links of one body. */
interface ILinkBranches {
  /** Links below the common one on either side, whose joints alone move both against each other. */
  readonly links: readonly number[];

  /** Every link above either of both. */
  readonly all: readonly number[];

  /** The lowest link that carries both. */
  readonly common: number;

  /** Whether one of `links` comes off within the interval, so that it follows the world and not the common link. */
  readonly parted: boolean;
}

/** Find the links that move two links of one body against each other over an interval. */
export function linkBranches(
  { rig, parted }: IAutoMovieStagedBody,
  from: number,
  to: number,
  interval: IAutoMovieMotionInterval,
): ILinkBranches {
  const a = linkChain(rig, from);
  const b = linkChain(rig, to);
  // The two paths end with exactly the same ancestors, in root-last
  // order. Keep the original order of both branches and of their union.
  let left = a.length;
  let right = b.length;
  while (left > 0 && right > 0 && a[left - 1] === b[right - 1]) {
    --left;
    --right;
  }
  const other = b.slice(0, right);
  const links: readonly number[] = [...a.slice(0, left), ...other];
  return {
    links,
    all: [...a, ...other],
    common: a[left]!,
    parted: parted?.some(({ link, interval: off }) =>
      links.includes(link) &&
      (interval.start < interval.end
        ? off.start < interval.end && off.end > interval.start
        : off.start <= interval.end && off.end >= interval.start)) ?? false,
  };
}
