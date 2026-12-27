import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { chainCurves } from "../curve-writing/chainCurves";
import { coverTime } from "../curve-writing/coverTime";

/**
 * Write the links that came off one body in entries that follow each other, each link from the second at
 * which it came off up to an end.
 *
 * A link is off for good. So where a later entry says nothing of it, it stays where it was last. Of two
 * entries that take a link over at one second the later one in the list counts.
 *
 * @param entries Entries of the body, in any order.
 */
export function chainParted(
  entries: readonly Pick<IAutoMovieResolvedPieces, "interval" | "parted">[],
  end: number,
): NonNullable<IAutoMovieResolvedPieces["parted"]> {
  const sorted = [...entries].sort(
    (a, b) => a.interval.start - b.interval.start,
  );
  const links: ReadonlySet<number> = new Set(
    sorted.flatMap(({ parted }) => parted?.map(({ link }) => link) ?? []),
  );
  return Array.from(links, (link) => {
    const own = sorted
      .flatMap(({ parted }) => parted?.filter((one) => one.link === link) ?? [])
      .sort((a, b) => a.place.times[0]! - b.place.times[0]!)
      .filter(
        ({ place }, index, all) =>
          all[index + 1] === undefined || place.times[0]! < all[index + 1]!.place.times[0]!,
      );
    const chain = (kind: "place" | "attitude"): IAutoMovieStagedCurve =>
      chainCurves(
        own.map((one, index) => {
          const start: number = one[kind].times[0]!;
          const next: number | undefined = own[index + 1]?.[kind].times[0];
          return coverTime(one[kind], {
            start,
            end: next ?? Math.max(start, end),
          });
        }),
      );
    return { link, place: chain("place"), attitude: chain("attitude") };
  });
}
