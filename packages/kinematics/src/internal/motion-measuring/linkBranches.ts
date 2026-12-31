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
  const [a, b]: readonly (readonly number[])[] = [linkChain(rig, from), linkChain(rig, to)];
  const links: readonly number[] = [
    ...a!.filter((link) => !b!.includes(link)),
    ...b!.filter((link) => !a!.includes(link)),
  ];
  return {
    links,
    all: [...new Set([...a!, ...b!])],
    common: a!.find((link) => b!.includes(link))!,
    parted: parted?.some(({ link, interval: off }) =>
      links.includes(link) &&
      (interval.start < interval.end
        ? off.start < interval.end && off.end > interval.start
        : off.start <= interval.end && off.end >= interval.start)) ?? false,
  };
}
