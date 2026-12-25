import type {
  IAutoMovieResolvedPartedPieces,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedBody,
  IAutoMovieStagedParted,
} from "@automovie/interface";

import type { CurveList } from "./CurveList";
import type { ReportFinding } from "./ReportFinding";
import { writeRootCurve } from "./writeRootCurve";

/**
 * Write the links of a body that come off, each with its curves in the world from that
 * second to the end of the body.
 *
 * @param entries The entries of the body, by their begin, cut where a link comes off.
 */
export function writeParted(
  id: string,
  entries: readonly IAutoMovieResolvedPieces[],
  list: CurveList,
  report: ReportFinding,
): Pick<IAutoMovieStagedBody, "parted"> {
  const last: IAutoMovieResolvedPieces | undefined = entries.at(-1);
  if (!last?.parted) return {};
  const parted: readonly IAutoMovieStagedParted[] = last.parted.map(
    ({ link }) => {
      const find = ({
        parted: own,
      }: IAutoMovieResolvedPieces): IAutoMovieResolvedPartedPieces | undefined =>
        own?.find((one) => one.link === link);
      const run: readonly IAutoMovieResolvedPieces[] = entries.filter(find);
      const write = (kind: "place" | "attitude"): number =>
        writeRootCurve(
          run,
          (entry) => find(entry)![kind],
          `the ${kind} of the link ${link} of ${id}`,
          list,
          report,
        );
      return {
        link,
        interval: { start: run[0]!.interval.start, end: last.interval.end },
        place: write("place"),
        attitude: write("attitude"),
      };
    },
  );
  return {
    parted: [...parted].sort((a, b) => a.interval.start - b.interval.start),
  };
}
