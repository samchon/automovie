import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { chainCurves } from "../least-work/chainCurves";
import { cutCurve } from "../least-work/cutCurve";
import { standCurve } from "../curve-writing/standCurve";
import { findPieces } from "../pose-joining/findPieces";

/**
 * The movement of a body from a second on as one entry, or `null` where nothing runs.
 *
 * Entries that follow each other in time become one curve for each number, and a curve that
 * comes again is written out. Between two entries a number keeps its last value. The four
 * numbers of an attitude go on with the sign that is nearer.
 */
export function joinRunning(
  over: readonly IAutoMovieResolvedPieces[],
  body: number,
  start: number,
): IAutoMovieResolvedPieces | null {
  const now: IAutoMovieResolvedPieces | null = findPieces(
    over,
    body,
    start,
    "right",
  );
  const entries: readonly IAutoMovieResolvedPieces[] = over
    .filter((one) => one.body === body && one.interval.end > start)
    .sort((a, b) => a.interval.start - b.interval.start);
  const again: boolean = entries.some(({ place, attitude, coordinates }) =>
    [place, attitude, ...coordinates].some((curve) => curve?.repeats),
  );
  if (
    entries.length === 0 ||
    (entries.length === 1 &&
    entries[0] === now &&
    !again)
  )
    return now;

  const spans: readonly IAutoMovieMotionInterval[] = entries.map(
    ({ interval }) => ({
      start: Math.max(start, interval.start),
      end: interval.end,
    }),
  );
  const join = (
    curves: readonly (IAutoMovieStagedCurve | null)[],
  ): IAutoMovieStagedCurve | null => {
    const parts: readonly IAutoMovieStagedCurve[] = curves.flatMap(
      (curve, index) => (curve
        ? [cutCurve(curve, spans[index]!.start, spans[index]!.end)]
        : []),
    );
    if (parts.length === 0) return null;
    return chainCurves(
      parts[0]!.kind === "attitude" ? nearSigns(parts) : parts,
    );
  };
  // A link that came off has curves from that second on alone.
  const joinParted = (
    link: number,
    kind: "place" | "attitude",
  ): IAutoMovieStagedCurve => {
    const parts: readonly IAutoMovieStagedCurve[] = entries.flatMap(
      ({ parted }, index) => {
        const curve: IAutoMovieStagedCurve | undefined = parted?.find(
          (one) => one.link === link,
        )?.[kind];
        const span: IAutoMovieMotionInterval = spans[index]!;
        return curve
          ? [cutCurve(curve, Math.max(span.start, curve.times[0]!), span.end)]
          : [];
      },
    );
    return chainCurves(kind === "attitude" ? nearSigns(parts) : parts);
  };
  const parted: readonly number[] = Array.from(
    new Set(entries.flatMap((one) => one.parted?.map(({ link }) => link) ?? [])),
  );
  const { still } = entries[0]!;
  return {
    body,
    still,
    holder: entries[0]!.holder,
    interval: { start: spans[0]!.start, end: spans.at(-1)!.end },
    place: join(entries.map(({ place }) => place)),
    attitude: join(entries.map(({ attitude }) => attitude)),
    ...(parted.length > 0 && {
      parted: parted.map((link) => ({
        link,
        place: joinParted(link, "place"),
        attitude: joinParted(link, "attitude"),
      })),
    }),
    coordinates: Array.from(still, (value, coordinate) => {
      const stays: boolean = entries.every(
        (one) => !one.coordinates[coordinate] && one.still[coordinate] === value,
      );
      return stays
        ? null
        : join(
            entries.map(
              (one, index) => one.coordinates[coordinate] ?? standCurve("scalar", [one.still[coordinate]!], spans[index]!),
            ),
          );
    }),
  };
}

/** Turn the signs of each attitude so that it goes on from the end of the one before it. */
function nearSigns(
  parts: readonly IAutoMovieStagedCurve[],
): readonly IAutoMovieStagedCurve[] {
  const last: Float64Array = new Float64Array(4);
  return parts.map((part) => {
    const cosine: number = last.reduce(
      (sum, one, c) => sum + one * part.coefficients[4 * c]!,
      0,
    );
    const turned: IAutoMovieStagedCurve = cosine < 0
      ? { ...part, coefficients: part.coefficients.map((one) => -one) }
      : part;
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      turned,
      turned.times.at(-1)!,
      "left",
      last,
    );
    return turned;
  });
}
