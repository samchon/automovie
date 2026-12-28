import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { heldReadsOfFrame } from "../frame-owners/heldReadsOfFrame";
import { holderLink } from "../frame-owners/holderLink";
import type { IRootSection } from "../root-carrying/IRootSection";
import { sourcesOfSection } from "../root-carrying/sourcesOfSection";
import { overlapInTime } from "../schedule-setting/overlapInTime";

/**
 * Choose the section that is worked on next, so that everything that it reads is finished.
 *
 * It is the first one in the list, unless that one waits for another of the same second. When all of
 * them wait for each other, a root whose base is known in the world is written there. Nothing is
 * lost by that, and the others can follow it. Without such a root the first one goes ahead, and what it
 * waits for is told to whoever asks.
 *
 * @param sections Sections that are not worked on yet, in order of time. There is one at least.
 * @param done The finished movement.
 */
export function nextSection(
  staging: IAutoMovieResolvedStaging,
  sections: readonly IRootSection[],
  done: readonly IAutoMovieResolvedPieces[],
  seconds?: Float64Array,
): INext {
  let doneByBody: Map<number, IAutoMovieResolvedPieces[]> | undefined;
  let maxEndByBody: Map<number, number> | undefined;
  const indexDone = (): void => {
    if (doneByBody !== undefined) return;
    doneByBody = new Map();
    maxEndByBody = new Map();
    for (const entry of done) {
      let own: IAutoMovieResolvedPieces[] | undefined = doneByBody.get(entry.body);
      if (own === undefined) {
        own = [];
        doneByBody.set(entry.body, own);
      }
      own.push(entry);
      const prev: number = maxEndByBody.get(entry.body) ?? -Infinity;
      if (entry.interval.end > prev) maxEndByBody.set(entry.body, entry.interval.end);
    }
  };

  const { start } = sections[0]!.interval;
  const waiting: INext[] = [];
  for (const [index, section] of sections.entries()) {
    if (section.interval.start !== start) break;
    const liveLate: readonly number[] = [...new Set(sourcesOfSection(staging, section, seconds))].filter(
      (body) => !isKnown(body, section.interval, [section.body]),
    );
    const heldLate: readonly number[] =
      seconds !== undefined && typeof section.by === "object"
        ? heldReadsOfFrame(section.by.way.in, seconds, section.interval.start)
            .filter(({ body, second }) => {
              const begin: number = seconds[staging.bodies[body]!.from]!;
              if (
                second <= begin && (body === section.body || staging.bodies[body]!.start !== null)
              )
                return false;
              return !isKnown(body, { start: second, end: second }, []);
            })
            .map(({ body }) => body)
        : [];
    const late: readonly number[] = [...new Set([...liveLate, ...heldLate])];
    if (late.length === 0) return { index, section, late };
    waiting.push({ index, section, late });
  }
  const based: INext | undefined = waiting.find(
    ({ section }) => section.by === "base",
  );
  return based === undefined
    ? waiting[0]!
    : {
        index: based.index,
        section: { ...based.section, holder: -1 },
        late: [],
      };

  /**
   * Whether the place of a body in the world is known all along a time. What bears it has to be known
   * as well.
   *
   * @param open Bodies that ask. One that hangs on them is not known without them.
   */
  function isKnown(
    rootBody: number,
    rootInterval: IAutoMovieMotionInterval,
    open: readonly number[],
  ): boolean {
    indexDone();
    const active: Set<number> = new Set(open);
    const stack: (
      | { readonly leave: number }
      | { readonly body: number; readonly interval: IAutoMovieMotionInterval }
    )[] = [{ body: rootBody, interval: rootInterval }];
    while (stack.length > 0) {
      const top = stack.pop()!;
      if ("leave" in top) {
        active.delete(top.leave);
        continue;
      }
      const { body, interval } = top;
      if (active.has(body)) return false;
      const own: readonly IAutoMovieResolvedPieces[] | undefined = doneByBody!.get(body);
      if (own === undefined || (maxEndByBody!.get(body) ?? -Infinity) < interval.end)
        return false;
      let pushedLeave: boolean = false;
      for (const entry of own) {
        if (!overlapInTime(entry.interval, interval)) continue;
        const bearer: number = entry.holder === -1
          ? -1
          : (holderLink(staging, body, entry.holder)?.body ?? -1);
        if (bearer === -1) continue;
        if (!pushedLeave) {
          active.add(body);
          stack.push({ leave: body });
          pushedLeave = true;
        }
        stack.push({
          body: bearer,
          interval: {
            start: Math.max(entry.interval.start, interval.start),
            end: Math.min(entry.interval.end, interval.end),
          },
        });
      }
    }
    return true;
  }
}

/** The section that is worked on next. */
interface INext {
  /** Its place in the list. */
  readonly index: number;

  /** The section, with the axes in which it is written. */
  readonly section: IRootSection;

  /** Numbers of the bodies that it reads and whose place nobody knows yet. */
  readonly late: readonly number[];
}
