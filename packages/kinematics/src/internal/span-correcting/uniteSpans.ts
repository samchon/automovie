import { AutoMovieGeometryDependency } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedSpan,
} from "@automovie/interface";

import type { ITarget } from "../target-solving/ITarget";
import { isUnstated } from "./isUnstated";
import { sharesUnknown } from "./sharesUnknown";

/**
 * Make one span of all that touch in time and share an unknown.
 *
 * A second correction of one coordinate would otherwise lie on the first, and its solve
 * would start from an answer in place of the base. Two that share nothing stay two, so
 * each keeps an answer of its own when the other one changes.
 *
 * Where a span was solved only because it missed most there, a newer one that touches it and misses
 * elsewhere takes that second over, unless a stated second lies between both. The correction that
 * follows is made anew, so an old worst second would only cut its time shorter.
 *
 * @param spans New spans, then older ones. The numbers of violations belong to one check,
 *   so an older span comes without any.
 * @param targets Declared poses, whose seconds always stay.
 */
export function uniteSpans(
  spans: readonly IAutoMovieResolvedSpan[],
  targets: readonly Pick<ITarget, "second" | "statements">[],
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
      group[slot] === slot ? [dropOvertaken(spans.filter((__, other) => group[other] === slot), targets).reduce(unite)] : [],
    )
    .sort((a, b) => a.interval.start - b.interval.start || a.interval.end - b.interval.end);
}

/** Take the solved second from each span whose worst second a newer one has overtaken. */
function dropOvertaken(
  spans: readonly IAutoMovieResolvedSpan[],
  targets: readonly Pick<ITarget, "second" | "statements">[],
): readonly IAutoMovieResolvedSpan[] {
  if (spans.length === 1) return spans;
  const loose: readonly boolean[] = spans.map((span) => isUnstated(span, targets));
  const stated: readonly number[] = spans.flatMap(({ seconds }, index) => (loose[index] ? [] : Array.from(seconds)));
  const kept: IAutoMovieResolvedSpan[] = [];
  return spans.map((span, index): IAutoMovieResolvedSpan => {
    if (!loose[index]) return span;
    const isOvertaken: boolean = kept.some((newer) => touch(newer, span) &&
      !stated.some((second) => Math.min(newer.worst, span.worst) <= second && second <= Math.max(newer.worst, span.worst)));
    if (isOvertaken) return { ...span, seconds: new Float64Array(0) };
    kept.push(span);
    return span;
  });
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
