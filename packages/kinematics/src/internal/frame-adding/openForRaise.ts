import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import { rigidFrame } from "../frame-moving/rigidFrame";
import { movesLink } from "../frame-owners/movesLink";
import { tiedLinks } from "../frame-owners/tiedLinks";
import { freeCoordinates } from "../joint-keeping/freeCoordinates";
import type { ITimed } from "../leg-solving/ITimed";
import type { IRootSection } from "../root-carrying/IRootSection";
import { rootSections } from "../root-carrying/rootSections";
import { overlapInTime } from "../schedule-setting/overlapInTime";
import { statementInterval } from "../schedule-setting/statementInterval";

/**
 * Tell what may move over a time so that frames go where additions want them, and what stays.
 *
 * It is what the additions let move, as far as nothing else decides it. A root that a way places
 * stays, because that place has an owner. One that a base places moves only for an addition over a
 * frame that no joint parts from it, since such an addition is stated over that very base. One that
 * something carries goes with what carries it: the relation has to hold on, and what it lets move may
 * move as well. Where a held link would be moved, the joints that lead to it may give way too, so that
 * it stays.
 *
 * @param additions Numbers of the additions.
 * @param own Bodies of the step. Any other one is finished or has not come yet.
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
    if (statement.type !== "addition") return false;
    const { rig } = staging.bodies[body]!;
    return statement.on.filter(({ type }) => type === "frame").some((_, index) => {
      const rigid = rigidFrame(frames[2 * index]!);
      return rigid?.body === body && !rig.coordinates.some((_one, one) => movesLink(rig, one, rigid.link));
    });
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
  const targeted: Set<string> = new Set();
  for (const addition of additions) {
    visit(addition);
    const { statement, frames } = staging.statements[addition]!;
    if (statement.type !== "addition") continue;
    let frameIndex: number = 0;
    for (const on of statement.on) {
      if (on.type !== "frame") continue;
      const rigid = rigidFrame(frames[2 * frameIndex]!);
      ++frameIndex;
      if (rigid !== null && rigid.body >= 0)
        targeted.add(`${rigid.body}/${rigid.link}`);
    }
  }

  const isTargetedRelation = (
    statement: number,
    body: number,
    link: number,
    time: IAutoMovieMotionInterval,
  ): boolean => {
    const { statement: decl } = staging.statements[statement]!;
    if (decl.type !== "relation") return false;
    if (interval.start < time.start || time.end < interval.end) return false;
    return targeted.has(`${body}/${link}`);
  };

  const held: AutoMovieKinematicsMotionAddition.IHeldLink[] = [];
  const unknowns: IAutoMovieResolvedPart.IUnknown[] = [];
  for (const body of [...found.keys()].sort((a, b) => a - b)) {
    const { free, moves, root } = found.get(body)!;
    if (!root && moves.size === 0) continue;
    const { rig } = staging.bodies[body]!;
    for (const { statement, link, interval: time } of tiedLinks(timed, pieces, body, interval)) {
      if (holds.has(statement)) continue;
      // Enforce full-interval relations on directly targeted links via `holds` instead of a 6-DOF
      // `held` pin so open directions (e.g. surface slides) and co-targeted clasps move legally.
      if (isTargetedRelation(statement, body, link, time)) {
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
    part: { statements: Int32Array.from(holds).sort(), unknowns, after: new Int32Array(0) },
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
