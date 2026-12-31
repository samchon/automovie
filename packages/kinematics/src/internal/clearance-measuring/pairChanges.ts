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
  let piecesByBody: Map<number, IAutoMovieResolvedPieces[]> | undefined;
  const roots: Map<number, IRoot> = new Map();
  const formCoordinates: Map<number, ReadonlyMap<number, readonly number[]>> = new Map();
  /** The time for which the unchanged bodies below are known. */
  let last: IAutoMovieMotionInterval | null = null;
  const ownUnchanged: Map<number, boolean> = new Map();
  const worldUnchanged: Map<number, boolean> = new Map();
  const overlaps = (
    window: IAutoMovieMotionInterval,
    seconds: readonly IAutoMovieMotionInterval[] | undefined,
  ): boolean => {
    if (seconds === undefined || seconds.length === 0) return false;
    for (let i: number = 0; i < seconds.length; ++i) {
      const one: IAutoMovieMotionInterval = seconds[i]!;
      if (
        window.start < window.end
          ? one.start < window.end && one.end > window.start
          : one.start <= window.end && one.end >= window.start
      )
        return true;
    }
    return false;
  };
  const isOwnUnchanged = (
    body: number,
    window: IAutoMovieMotionInterval,
  ): boolean => {
    const known: boolean | undefined = ownUnchanged.get(body);
    if (known !== undefined) return known;
    const own: IBodyChanges = changes![body]!;
    let clean: boolean = !overlaps(window, own.root);
    if (clean) {
      for (let c: number = 0; c < own.coordinates.length; ++c) {
        if (overlaps(window, own.coordinates[c])) {
          clean = false;
          break;
        }
      }
    }
    ownUnchanged.set(body, clean);
    return clean;
  };
  const isWorldUnchanged = (
    body: number,
    window: IAutoMovieMotionInterval,
    visiting: Set<number>,
  ): boolean => {
    const known: boolean | undefined = worldUnchanged.get(body);
    if (known !== undefined) return known;
    if (!isOwnUnchanged(body, window)) {
      worldUnchanged.set(body, false);
      return false;
    }
    const { holders, isPlain }: IRoot = rootOf(body);
    if (!isPlain || visiting.has(body)) {
      worldUnchanged.set(body, false);
      return false;
    }
    visiting.add(body);
    let clean: boolean = true;
    for (let i: number = 0; i < holders.length; ++i) {
      if (!isWorldUnchanged(holders[i]!.body, window, visiting)) {
        clean = false;
        break;
      }
    }
    visiting.delete(body);
    worldUnchanged.set(body, clean);
    return clean;
  };
  const linkFormCoordinates = (body: number, link: number): readonly number[] => {
    let byLink = formCoordinates.get(body);
    if (byLink === undefined) {
      const built = new Map<number, number[]>();
      const { rig } = bodies[body]!;
      const declaredLinks = rig.rig?.links;
      if (declaredLinks !== undefined) {
        for (let i: number = 0; i < declaredLinks.length; ++i) {
          const forms = declaredLinks[i]!.forms;
          if (!forms?.length) continue;
          const channels = new Set(forms.map(({ channel }) => channel));
          const coords: number[] = [];
          for (let c: number = 0; c < rig.coordinates.length; ++c)
            if (channels.has(rig.coordinates[c]!.of)) coords.push(c);
          if (coords.length > 0) built.set(i, coords);
        }
      }
      byLink = built;
      formCoordinates.set(body, byLink);
    }
    return byLink.get(link) ?? EMPTY_COORDS;
  };
  return (a, b, time) => {
    changes ??= findChanges(before, after, bodies.length);
    if (last === null || time.start !== last.start || time.end !== last.end) {
      last = { start: time.start, end: time.end };
      ownUnchanged.clear();
      worldUnchanged.clear();
    }
    if (a.body === b.body) {
      if (rootOf(a.body).partedByLink.size === 0 && isOwnUnchanged(a.body, time))
        return null;
    } else if (
      isWorldUnchanged(a.body, time, new Set()) &&
      isWorldUnchanged(b.body, time, new Set())
    )
      return null;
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
    const noteForms = ({ body, link }: ILinkName, window: IAutoMovieMotionInterval): void => {
      const coords = linkFormCoordinates(body, link);
      if (coords.length === 0) return;
      const own: IBodyChanges = changes![body]!;
      for (let i: number = 0; i < coords.length; ++i)
        note(window, own.coordinates[coords[i]!]);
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
      const { holders, partedByLink, isPlain }: IRoot = rootOf(body);
      for (let at: number = link; at !== carrier; at = links[at]!.parent) {
        const { count, first } = links[at]!;
        for (
          let coordinate: number = first;
          coordinate < first + count;
          ++coordinate
        )
          note(window, own.coordinates[coordinate]);
        // Once this branch comes off, the carrier moves the other branch relative to its world curve.
        if (carrier >= 0) {
          const parted: readonly IAutoMovieMotionInterval[] | undefined =
            partedByLink.get(at);
          if (parted !== undefined)
            for (const part of parted) {
              const from: number = Math.max(window.start, part.start);
              const to: number = Math.min(window.end, part.end);
              if (from < to || (from === to && window.start === window.end))
                follow({ body, link: carrier }, -1, followed, { start: from, end: to });
            }
        }
      }
      if (carrier >= 0) return;
      note(window, own.root);
      if (!isPlain || followed.includes(body)) note(window, [window]);
      else for (const holder of holders)
        follow(holder, -1, [...followed, body], window);
    };
    noteForms(a, time);
    noteForms(b, time);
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
    if (a === b) return a;
    const { links } = bodies[body]!.rig;
    const pa: number = links[a]!.parent;
    const pb: number = links[b]!.parent;
    if (pa === b) return b;
    if (pb === a) return a;
    if (pa === pb) return pa;
    const above: Set<number> = new Set();
    for (let at: number = a; at >= 0; at = links[at]!.parent) above.add(at);
    let at: number = b;
    while (at >= 0 && !above.has(at)) at = links[at]!.parent;
    return at;
  }

  function rootOf(body: number): IRoot {
    const known: IRoot | undefined = roots.get(body);
    if (known !== undefined) return known;
    if (piecesByBody === undefined) {
      piecesByBody = new Map();
      const index = (list: readonly IAutoMovieResolvedPieces[]): void => {
        for (let i: number = 0; i < list.length; ++i) {
          const one: IAutoMovieResolvedPieces = list[i]!;
          let group = piecesByBody!.get(one.body);
          if (group === undefined) {
            group = [];
            piecesByBody!.set(one.body, group);
          }
          group.push(one);
        }
      };
      index(before);
      index(after);
    }
    const own: readonly IAutoMovieResolvedPieces[] = piecesByBody.get(body) ?? [];
    const holders: Map<string, ILinkName> = new Map();
    const seenHolders: Set<number> = new Set();
    const partedByLink: Map<number, IAutoMovieMotionInterval[]> = new Map();
    let isPlain: boolean = true;
    for (let i: number = 0; i < own.length; ++i) {
      const piece: IAutoMovieResolvedPieces = own[i]!;
      const { holder, interval, parted } = piece;
      if (holder >= 0 && !seenHolders.has(holder)) {
        seenHolders.add(holder);
        for (const frame of statements[holder]!.frames.slice(0, 2)) {
          if (frame.type !== "fixed") isPlain = false;
          else if (frame.body >= 0 && frame.body !== body)
            holders.set(`${frame.body}/${frame.link}`, frame);
        }
      }
      if (parted !== undefined)
        for (const { link, place } of parted) {
          let list = partedByLink.get(link);
          if (list === undefined) {
            list = [];
            partedByLink.set(link, list);
          }
          list.push({
            start: Math.max(interval.start, place.times[0]!),
            end: interval.end,
          });
        }
    }
    const found: IRoot = { holders: [...holders.values()], partedByLink, isPlain };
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

  /** Times in either movement when a branch has its own world curve, grouped by link. */
  readonly partedByLink: ReadonlyMap<number, readonly IAutoMovieMotionInterval[]>;

  /** Whether every holder is a place on a link. */
  readonly isPlain: boolean;
}

const EMPTY_COORDS: readonly number[] = [];
