import { AutoMovieGeometryDependency } from "@automovie/geometry";
import type {
  IAutoMovieResolvedSpan,
} from "@automovie/interface";

import { distinctSeconds } from "../curve-writing/distinctSeconds";
import { uniteUnknowns } from "./uniteUnknowns";

/**
 * Make one span of all that touch in time and share an unknown.
 *
 * A second correction of one coordinate would otherwise lie on the first, and its solve
 * would start from an answer in place of the base. Two that share nothing stay two, so
 * each keeps an answer of its own when the other one changes.
 *
 * All solved seconds stay, one for each instant, also the worst one of an older span that nothing states. The correction
 * that follows is made anew, so without a pose there the older miss would come back.
 *
 * @param spans New spans, then older ones. The numbers of violations belong to one check,
 *   so an older span comes without any.
 */
export function uniteSpans(
  spans: readonly IAutoMovieResolvedSpan[],
): readonly IAutoMovieResolvedSpan[] {
  // Expanding a correction in time gives each of its axes the whole new
  // interval. Sweep again after a union, including axes contributed by
  // different members. Each nonempty forest removes at least one group.
  let current = spans;
  let slots = spans.map((_, index) => index);
  while (current.length > 1) {
    const links = overlaps(current);
    if (!links.length) break;
    const group = AutoMovieGeometryDependency.group(current.length, links);
    const indices = new Map<number, number>();
    const members: IAutoMovieResolvedSpan[][] = [];
    // Keep original order even across several unions. The first bend at
    // each second is the newest reading, even if its group joined last.
    slots = slots.map((slot, i) => {
      const root = group[slot]!;
      let index = indices.get(root);
      if (index === undefined) {
        index = members.length;
        members.push([]);
        indices.set(root, index);
      }
      members[index]!.push(spans[i]!);
      return index;
    });
    current = members.map(unite);
  }
  return [...current].sort(
    (a, b) => a.interval.start - b.interval.start || a.interval.end - b.interval.end,
  );
}

// In start order only the furthest end on each unknown is needed.
// Unlike two adjacent base pieces, corrections share their closed ends.
function overlaps(
  spans: readonly IAutoMovieResolvedSpan[],
): [number, number][] {
  const links: [number, number][] = [];
  const bodies = new Map<number, Map<number, number>>();
  const order = spans.map((_, i) => i).sort(
    (a, b) => spans[a]!.interval.start - spans[b]!.interval.start,
  );
  for (const i of order) {
    const { interval, unknowns } = spans[i]!;
    for (const { body, root, coordinates } of unknowns) {
      const seen = bodies.get(body) ?? new Map<number, number>();
      bodies.set(body, seen);
      const visit = (axis: number): void => {
        const previous = seen.get(axis);
        if (previous !== undefined) {
          const end = spans[previous]!.interval.end;
          if (previous !== i && interval.start <= end)
            links.push([previous, i]);
          if (interval.end <= end) return;
        }
        seen.set(axis, i);
      };
      if (root) visit(-1);
      for (const axis of coordinates) visit(axis);
    }
  }
  return links;
}

function unite(
  spans: readonly IAutoMovieResolvedSpan[],
): IAutoMovieResolvedSpan {
  const first = spans[0]!;
  if (spans.length === 1) return first;
  const extent = (
    key: "interval" | "violated",
  ): IAutoMovieResolvedSpan["interval"] => {
    let { start, end } = first[key];
    for (const span of spans) {
      start = Math.min(start, span[key].start);
      end = Math.max(end, span[key].end);
    }
    return { start, end };
  };
  const bends = new Map<number, IAutoMovieResolvedSpan.IBend>();
  const violations = new Set<number>();
  const statements = new Set<number>();
  for (const span of spans) {
    for (const bend of span.bends ?? []) {
      const prior = bends.get(bend.second);
      if (!prior) bends.set(bend.second, bend);
      else if (bend.rate > prior.rate || bend.acceleration > prior.acceleration ||
        (bend.jerk ?? 0) > (prior.jerk ?? 0)) {
        const jerk = Math.max(prior.jerk ?? 0, bend.jerk ?? 0);
        bends.set(bend.second, {
          second: bend.second,
          rate: Math.max(prior.rate, bend.rate),
          acceleration: Math.max(prior.acceleration, bend.acceleration),
          ...(jerk > 0 && { jerk }),
        });
      }
    }
    for (const index of span.violations) violations.add(index);
    for (const index of span.statements) statements.add(index);
  }
  return {
    ...(bends.size ? { bends: [...bends.values()].sort((a, b) => a.second - b.second) } : {}),
    interval: extent("interval"),
    violated: extent("violated"),
    violations: Int32Array.from(violations).sort(),
    statements: Int32Array.from(statements).sort(),
    worst: first.worst,
    seconds: Float64Array.from(distinctSeconds(spans.flatMap((span) => [...span.seconds]))),
    unknowns: uniteUnknowns(spans.flatMap((span) => span.unknowns)),
  };
}
