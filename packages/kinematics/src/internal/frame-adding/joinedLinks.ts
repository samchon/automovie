import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { rigidFrame } from "../frame-moving/rigidFrame";
import { movesLink } from "../frame-owners/movesLink";
import { ownersOfFrame } from "../frame-owners/ownersOfFrame";
import { tiedLinks } from "../frame-owners/tiedLinks";
import { freeCoordinates } from "../joint-keeping/freeCoordinates";
import type { ITimed } from "../leg-solving/ITimed";

function relationLinksOf(
  staging: IAutoMovieResolvedStaging,
): ReadonlyMap<number, ReadonlySet<number>> {
  const byBody: Map<number, Set<number>> = new Map();
  for (const { statement: { type }, frames } of staging.statements) {
    if (type !== "relation") continue;
    for (const frame of frames) {
      if (frame.type !== "fixed") continue;
      let links: Set<number> | undefined = byBody.get(frame.body);
      if (links === undefined) {
        links = new Set();
        byBody.set(frame.body, links);
      }
      links.add(frame.link);
    }
  }
  return byBody;
}

/**
 * Follow the relations that hold over a whole time from some links to every link that goes along with them.
 *
 * A link that no free joint of its body moves stays where it is, so nothing is followed beyond it.
 *
 * @param from The links that are led.
 */
export function joinedLinks(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  from: readonly ILink[],
  time: IAutoMovieMotionInterval,
): IJoined {
  const { staging } = timed;
  const relLinks = relationLinksOf(staging);
  const statements: Set<number> = new Set();
  const bodies: Set<number> = new Set(from.map(({ body }) => body));
  const links: IFollowed[] = [];
  const waiting: ILink[] = [...from];
  const seenLinks: Map<number, Set<number>> = new Map();
  for (const one of from) {
    let own = seenLinks.get(one.body);
    if (own === undefined) {
      own = new Set();
      seenLinks.set(one.body, own);
    }
    own.add(one.link);
  }
  for (let i: number = 0; i < waiting.length; ++i) {
    const { body, link } = waiting[i]!;
    // Most led links are in no relation. For these the pieces need not be read.
    if (!relLinks.get(body)?.has(link)) continue;
    for (const tied of tiedLinks(timed, pieces, body, time)) {
      const { statement: { type }, frames } = staging.statements[tied.statement]!;
      if (
        type !== "relation" || tied.link !== link || statements.has(tied.statement) ||
        time.start < tied.interval.start || tied.interval.end < time.end
      )
        continue;
      statements.add(tied.statement);
      for (const frame of frames) {
        const rigid: IAutoMovieResolvedFrameFixed | null = rigidFrame(frame);
        if (rigid === null)
          ownersOfFrame(frame).forEach((one) => bodies.add(one));
        if (
          rigid === null || rigid.body < 0 ||
          seenLinks.get(rigid.body)?.has(rigid.link)
        )
          continue;
        const { rig } = staging.bodies[rigid.body]!;
        const coordinates: readonly number[] = freeCoordinates(timed, pieces, rigid.body, time).filter(
          (one) => movesLink(rig, one, rigid.link),
        );
        if (coordinates.length === 0) continue;
        bodies.add(rigid.body);
        let own = seenLinks.get(rigid.body);
        if (own === undefined) {
          own = new Set();
          seenLinks.set(rigid.body, own);
        }
        own.add(rigid.link);
        waiting.push(rigid);
        links.push({
          body: rigid.body,
          link: rigid.link,
          statement: tied.statement,
          coordinates,
        });
      }
    }
  }
  return { statements, bodies, links };
}

/** One link of one body. */
interface ILink {
  readonly body: number;
  readonly link: number;
}

/** A link that a relation takes along. */
interface IFollowed extends ILink {
  /** Number of that relation. */
  readonly statement: number;

  /** Every coordinate that may move it, rising. */
  readonly coordinates: readonly number[];
}

/** What goes along. */
interface IJoined {
  /** Numbers of the relations. */
  readonly statements: ReadonlySet<number>;

  /** Every body that has to be in its place before these links are led, those of the given ones among them. */
  readonly bodies: ReadonlySet<number>;

  /** The links beside the given ones. */
  readonly links: readonly IFollowed[];
}
