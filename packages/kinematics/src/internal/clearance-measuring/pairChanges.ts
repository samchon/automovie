import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { IBodyChanges } from "../least-work/IBodyChanges";
import { findChanges } from "../least-work/findChanges";

/**
 * Prepare to tell within which seconds two links can move otherwise to each other than in an earlier
 * movement of the same staging.
 *
 * Two links of one body are followed up to the link that carries both, any others up to the world, with
 * what holds their bodies. Outside of the seconds that are told every curve on these ways is the same bit
 * by bit, whatever the times of the staging are. A holder that is no link of a rig may follow a time, so
 * under it all seconds count.
 *
 * @returns Gives the shortest time that holds all changes within a time, or `null` when there are none.
 */
export function pairChanges(
  { bodies, statements }: IAutoMovieResolvedStaging,
  before: readonly IAutoMovieResolvedPieces[],
  after: readonly IAutoMovieResolvedPieces[],
): (
  a: ILinkName,
  b: ILinkName,
  time: IAutoMovieMotionInterval,
) => IAutoMovieMotionInterval | null {
  let changes: readonly IBodyChanges[] | undefined;
  const roots: Map<number, IRoot> = new Map();
  return (a, b, time) => {
    changes ??= findChanges(before, after, bodies.length);
    let start: number = Infinity;
    let end: number = -Infinity;
    const note = (
      window: IAutoMovieMotionInterval,
      seconds: readonly IAutoMovieMotionInterval[] = [],
    ): void => {
      for (const one of seconds) {
        if (
          window.start < window.end ? one.start >= window.end || one.end <= window.start : one.start > window.end || one.end < window.start
        )
          continue;
        start = Math.min(start, Math.max(one.start, window.start));
        end = Math.max(end, Math.min(one.end, window.end));
      }
    };
    /** Follow a link to a carrier of the same body, or with -1 through all holders. */
    const follow = (
      { body, link }: ILinkName,
      carrier: number,
      followed: readonly number[],
      window: IAutoMovieMotionInterval,
    ): void => {
      const own: IBodyChanges = changes![body]!;
      const { links } = bodies[body]!.rig;
      const { holders, parted, isPlain }: IRoot = rootOf(body);
      for (let at: number = link; at !== carrier; at = links[at]!.parent) {
        const { count, first } = links[at]!;
        for (
          let coordinate: number = first;
          coordinate < first + count;
          ++coordinate
        )
          note(window, own.coordinates[coordinate]);
        // Once this branch comes off, the carrier moves the other branch relative to its world curve.
        if (carrier >= 0)
          for (const part of parted) {
            if (part.link !== at) continue;
            const from: number = Math.max(window.start, part.start);
            const to: number = Math.min(window.end, part.end);
            if (from < to || (from === to && window.start === window.end))
              follow({ body, link: carrier }, -1, followed, { start: from, end: to });
          }
      }
      if (carrier >= 0) return;
      note(window, own.root);
      if (!isPlain || followed.includes(body)) note(window, [window]);
      else for (const holder of holders)
        follow(holder, -1, [...followed, body], window);
    };
    const carrier: number = a.body === b.body
      ? carrierOf(a.body, a.link, b.link)
      : -1;
    follow(a, carrier, [], time);
    follow(b, carrier, [], time);
    if (start > end) return null;
    return start === end ? time : { start, end };
  };

  /** The nearest link that carries both, which may be one of them. */
  function carrierOf(body: number, a: number, b: number): number {
    const { links } = bodies[body]!.rig;
    const above: Set<number> = new Set();
    for (let at: number = a; at >= 0; at = links[at]!.parent) above.add(at);
    let at: number = b;
    while (at >= 0 && !above.has(at)) at = links[at]!.parent;
    return at;
  }

  function rootOf(body: number): IRoot {
    const known: IRoot | undefined = roots.get(body);
    if (known !== undefined) return known;
    const own: readonly IAutoMovieResolvedPieces[] = [...before, ...after].filter(
      (one) => one.body === body,
    );
    const holders: Map<string, ILinkName> = new Map();
    let isPlain: boolean = true;
    for (const holder of new Set(own.map((one) => one.holder)))
      if (holder >= 0)
        for (const frame of statements[holder]!.frames.slice(0, 2)) {
          if (frame.type !== "fixed") isPlain = false;
          else if (frame.body >= 0 && frame.body !== body)
            holders.set(`${frame.body}/${frame.link}`, frame);
        }
    const parted = own.flatMap(({ interval, parted = [] }) =>
      parted.map(({ link, place }) => ({
        link,
        start: Math.max(interval.start, place.times[0]!),
        end: interval.end,
      })),
    );
    const found: IRoot = { holders: [...holders.values()], parted, isPlain };
    roots.set(body, found);
    return found;
  }
}

/** A link of a body by its numbers. */
interface ILinkName {
  readonly body: number;
  readonly link: number;
}

/** What carries the root of a body in either movement. */
interface IRoot {
  readonly holders: readonly ILinkName[];

  /** Times in either movement when a branch has its own world curve. */
  readonly parted: readonly (IAutoMovieMotionInterval & { readonly link: number })[];

  /** Whether every holder is a place on a link. */
  readonly isPlain: boolean;
}
