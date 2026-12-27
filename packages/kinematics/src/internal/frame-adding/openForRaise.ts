import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import { rigidFrame } from "../frame-moving/rigidFrame";
import { movesLink } from "../frame-owners/movesLink";
import { rootOfFrame } from "../frame-owners/rootOfFrame";
import { tiedLinks } from "../frame-owners/tiedLinks";
import { freeCoordinates } from "../joint-keeping/freeCoordinates";
import type { ITimed } from "../leg-solving/ITimed";
import type { IRootSection } from "../root-carrying/IRootSection";
import { rootSections } from "../root-carrying/rootSections";
import { overlapInTime } from "../schedule-setting/overlapInTime";
import { statementInterval } from "../schedule-setting/statementInterval";
import { joinedLinks } from "./joinedLinks";

/**
 * Tell what may move over a time so that frames go where additions want them, and what stays.
 *
 * It is what the additions let move, as far as nothing else decides it. A root that a way places
 * stays, because that place has an owner. One that a base places moves only for an addition over a
 * frame that no joint parts from it, since such an addition is stated over that very base. One that
 * something carries goes with what carries it: the relation has to hold on, and what it lets move may
 * move as well. Whatever a relation holds to a led link all along goes with it by its own joints. Where another
 * held link would be moved, the joints that lead to it may give way too, so that it stays.
 *
 * @param additions Numbers of the additions.
 * @param own Bodies that are led together. Any other one stays where it is.
 */
export function openForRaise(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  additions: Iterable<number>,
  own: ReadonlySet<number>,
  interval: IAutoMovieMotionInterval,
): IOpened {
  const { staging, reads, schedule: { seconds } } = timed;
  const sections: readonly IRootSection[] = rootSections(timed, true).filter(
    (one) => overlapInTime(one.interval, interval),
  );
  const holds: Set<number> = new Set();
  const found: Map<number, IFound> = new Map();
  /** Whether an addition names a frame that no joint parts from the root of a body. */
  const isOverRoot = (number: number, body: number): boolean => {
    const { statement, frames } = staging.statements[number]!;
    return statement.type === "addition" &&
      statement.on.filter(({ type }) => type === "frame").some((_, index) => rootOfFrame(staging, frames[2 * index]!) === body);
  };
  const visit = (statement: number): void => {
    for (const { body, root, coordinates } of reads.statements[statement]!.may) {
      if (!own.has(body)) continue;
      const known: IFound | undefined = found.get(body);
      const { free, moves } = known ??
        { free: freeCoordinates(timed, pieces, body, interval), moves: new Set<number>() };
      for (const one of coordinates) if (free.includes(one)) moves.add(one);
      const given: readonly IRootSection["by"][] = sections.filter((one) => one.body === body).map(
        ({ by }) => by,
      );
      const isOpen: boolean = root && !staging.bodies[body]!.fixed && given.every(
        (by) => by === "rest" || typeof by === "number" || (by === "base" && isOverRoot(statement, body)),
      );
      found.set(body, { free, moves, root: isOpen || known?.root === true });
      if (!isOpen || known?.root === true) continue;
      const isCarried: boolean = given.some((by) => typeof by === "number") ||
        pieces.some((one) => one.body === body && one.holder !== -1 && overlapInTime(one.interval, interval));
      if (!isCarried) continue;
      for (const [other, resolved] of staging.statements.entries()) {
        if (
          resolved.statement.type !== "relation" || holds.has(other) ||
          !reads.statements[other]!.may.some((one) => one.body === body && one.root)
        )
          continue;
        const { start, end } = statementInterval(staging, seconds, other);
        // One that holds for a part of the time keeps its link where it is.
        if (interval.start < start || end < interval.end) continue;
        holds.add(other);
        visit(other);
      }
    }
  };
  const targeted: IAutoMovieResolvedFrameFixed[] = [];
  for (const addition of additions) {
    visit(addition);
    const { statement, frames } = staging.statements[addition]!;
    if (statement.type !== "addition") continue;
    statement.on.filter(({ type }) => type === "frame").forEach((_, index) => {
      const rigid: IAutoMovieResolvedFrameFixed | null = rigidFrame(
        frames[2 * index]!,
      );
      if (rigid !== null && rigid.body >= 0) targeted.push(rigid);
    });
  }
  const joined: ReturnType<typeof joinedLinks> = joinedLinks(
    timed,
    pieces,
    targeted,
    interval,
  );
  // The body on the other side goes along by what the relation lets move of it, or else by all that leads there.
  for (const { body, statement, coordinates } of joined.links) {
    if (!own.has(body)) continue;
    const stated: Int32Array | undefined = reads.statements[statement]!.may.find(
      (one) => one.body === body,
    )?.coordinates;
    const opened: IFound = found.get(body) ??
      { free: freeCoordinates(timed, pieces, body, interval), moves: new Set<number>(), root: false };
    for (const one of coordinates)
      if (
      stated === undefined ||
      stated.includes(one)
    )
      opened.moves.add(one);
    found.set(body, opened);
  }

  const held: AutoMovieKinematicsMotionAddition.IHeldLink[] = [];
  const unknowns: IAutoMovieResolvedPart.IUnknown[] = [];
  for (const body of [...found.keys()].sort((a, b) => a - b)) {
    const { free, moves, root } = found.get(body)!;
    if (!root && moves.size === 0) continue;
    const { rig } = staging.bodies[body]!;
    for (
      const { statement, link, interval: time } of
      tiedLinks(timed, pieces, body, interval)
    ) {
      if (holds.has(statement)) continue;
      // Enforce full-interval relations on directly targeted links via `holds` instead of a 6-DOF
      // `held` pin so open directions (e.g. surface slides) and co-targeted clasps move legally.
      if (joined.statements.has(statement)) {
        holds.add(statement);
        continue;
      }
      held.push({ body, link, interval: time });
      if (root || [...moves].some((one) => movesLink(rig, one, link)))
        for (const one of free) if (movesLink(rig, one, link)) moves.add(one);
    }
    unknowns.push({ body, root, coordinates: Int32Array.from(moves).sort() });
  }
  return {
    part: {
      statements: Int32Array.from(holds).sort(),
      unknowns,
      after: new Int32Array(0),
    },
    held,
  };
}

/** What of one body may move so far. */
interface IFound {
  /** Every coordinate that a pose may choose. */
  readonly free: readonly number[];

  /** Those that move. */
  readonly moves: Set<number>;

  /** Whether its root does. */
  readonly root: boolean;
}

/** What is solved for some frames. */
interface IOpened {
  /** The unknowns, with the relations that carry these bodies. */
  readonly part: IAutoMovieResolvedPart;

  /** The links of these bodies that stay where the movement has them. */
  readonly held: readonly AutoMovieKinematicsMotionAddition.IHeldLink[];
}
