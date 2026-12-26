import { AutoMovieGeometryDependency } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedSpan,
} from "@automovie/interface";

import { sharesUnknown } from "./sharesUnknown";

/**
 * Make one span of all that touch in time and share an unknown.
 *
 * A second correction of one coordinate would otherwise lie on the first, and its solve
 * would start from an answer in place of the base. Two that share nothing stay two, so
 * each keeps an answer of its own when the other one changes.
 *
 * All solved seconds stay, also the worst one of an older span that nothing states. The correction
 * that follows is made anew, so without a pose there the older miss would come back.
 *
 * @param spans New spans, then older ones. The numbers of violations belong to one check,
 *   so an older span comes without any.
 */
export function uniteSpans(
  spans: readonly IAutoMovieResolvedSpan[],
): readonly IAutoMovieResolvedSpan[] {
  const links: [number, number][] = [];
  spans.forEach((one, a): void => {
    for (let b: number = 0; b < a; ++b)
      if (touch(one, spans[b]!) && sharesUnknown(one.unknowns, spans[b]!.unknowns))
        links.push([a, b]);
  });
  const group: readonly number[] = AutoMovieGeometryDependency.group(
    spans.length,
    links,
  );
  return spans
    .flatMap((_, slot): readonly IAutoMovieResolvedSpan[] =>
      group[slot] === slot ? [spans.filter((__, other) => group[other] === slot).reduce(unite)] : [],
    )
    .sort((a, b) => a.interval.start - b.interval.start || a.interval.end - b.interval.end);
}

function touch(a: IAutoMovieResolvedSpan, b: IAutoMovieResolvedSpan): boolean {
  return a.interval.start <= b.interval.end &&
    b.interval.start <= a.interval.end;
}

function unite(
  a: IAutoMovieResolvedSpan,
  b: IAutoMovieResolvedSpan,
): IAutoMovieResolvedSpan {
  const wider = (
    one: IAutoMovieResolvedSpan["interval"],
    other: IAutoMovieResolvedSpan["interval"],
  ): IAutoMovieResolvedSpan["interval"] => ({
    start: Math.min(one.start, other.start),
    end: Math.max(one.end, other.end),
  });
  const bodies: readonly number[] = Array.from(
    new Set([...a.unknowns, ...b.unknowns].map((unknown) => unknown.body)),
  ).sort((one, other) => one - other);
  // Where both have one at a second, the first span was found later and has read the curves anew.
  const bends: readonly IAutoMovieResolvedSpan.IBend[] = Array.from(
    new Map([...(b.bends ?? []), ...(a.bends ?? [])].map((bend) => [bend.second, bend] as const)).values(),
  ).sort((one, other) => one.second - other.second);
  return {
    ...(bends.length === 0 ? {} : { bends }),
    interval: wider(a.interval, b.interval),
    violated: wider(a.violated, b.violated),
    violations: joinNumbers(a.violations, b.violations),
    statements: joinNumbers(a.statements, b.statements),
    // The one that was found first stays, because nothing here tells which misses more.
    worst: a.worst,
    seconds: Float64Array.from(new Set([...a.seconds, ...b.seconds])).sort(),
    unknowns: bodies.map((body): IAutoMovieResolvedPart.IUnknown => {
      const both: readonly IAutoMovieResolvedPart.IUnknown[] = [...a.unknowns, ...b.unknowns].filter(
        (unknown) => unknown.body === body,
      );
      return {
        body,
        root: both.some((unknown) => unknown.root),
        coordinates: both.map((unknown) => unknown.coordinates).reduce(joinNumbers),
      };
    }),
  };
}

function joinNumbers(a: Int32Array, b: Int32Array): Int32Array {
  return Int32Array.from(new Set([...a, ...b])).sort();
}
