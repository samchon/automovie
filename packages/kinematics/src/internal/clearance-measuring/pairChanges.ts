import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { IBodyChanges } from "../least-work/IBodyChanges";
import { findChanges } from "../least-work/findChanges";

/** A link of a body by its numbers. */
interface ILinkName {
  readonly body: number;
  readonly link: number;
}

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
): (a: ILinkName, b: ILinkName, time: IAutoMovieMotionInterval) => IAutoMovieMotionInterval | null {
  let changes: readonly IBodyChanges[] | undefined;
  const roots: Map<number, IRoot> = new Map();
  return (a, b, time) => {
    changes ??= findChanges(before, after, bodies.length);
    let start: number = Infinity;
    let end: number = -Infinity;
    const all = (): void => {
      ({ start, end } = time);
    };
    const note = (seconds: readonly IAutoMovieMotionInterval[] = []): void => {
      for (const one of seconds) {
        if (time.start < time.end ? one.start >= time.end || one.end <= time.start : one.start > time.end || one.end < time.start)
          continue;
        start = Math.min(start, Math.max(one.start, time.start));
        end = Math.max(end, Math.min(one.end, time.end));
      }
    };
    /** Follow a link to a carrier of the same body, or with -1 through all holders. */
    const follow = ({ body, link }: ILinkName, carrier: number, followed: readonly number[]): void => {
      const own: IBodyChanges = changes![body]!;
      const { links } = bodies[body]!.rig;
      for (let at: number = link; at !== carrier; at = links[at]!.parent) {
        const { count, first } = links[at]!;
        for (let coordinate: number = first; coordinate < first + count; ++coordinate) note(own.coordinates[coordinate]);
      }
      const { holders, isParted, isPlain }: IRoot = rootOf(body);
      if (carrier >= 0) {
        // A link that has come off has curves of its own, which stand among those of the root.
        if (isParted) note(own.root);
        return;
      }
      note(own.root);
      if (!isPlain || followed.includes(body)) all();
      else for (const holder of holders) follow(holder, -1, [...followed, body]);
    };
    const carrier: number = a.body === b.body ? carrierOf(a.body, a.link, b.link) : -1;
    follow(a, carrier, []);
    follow(b, carrier, []);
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
    const own: readonly IAutoMovieResolvedPieces[] = [...before, ...after].filter((one) => one.body === body);
    const holders: Map<string, ILinkName> = new Map();
    let isPlain: boolean = true;
    for (const holder of new Set(own.map((one) => one.holder)))
      if (holder >= 0)
        for (const frame of statements[holder]!.frames.slice(0, 2)) {
          if (frame.type !== "fixed") isPlain = false;
          else if (frame.body >= 0 && frame.body !== body) holders.set(`${frame.body}/${frame.link}`, frame);
        }
    const found: IRoot = { holders: [...holders.values()], isParted: own.some(({ parted = [] }) => parted.length > 0), isPlain };
    roots.set(body, found);
    return found;
  }
}

/** What carries the root of a body in either movement. */
interface IRoot {
  readonly holders: readonly ILinkName[];

  /** Whether a link comes off it. */
  readonly isParted: boolean;

  /** Whether every holder is a place on a link. */
  readonly isPlain: boolean;
}
