import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { IKeptGap } from "../edge-passing/IKeptGap";
import { needsSolids } from "../edge-passing/needsSolids";
import { prepareSolids } from "../edge-passing/prepareSolids";
import { activeAt } from "../frame-moving/activeAt";
import { bodyOfLink } from "../frame-owners/bodyOfLink";
import type { ITimed } from "../leg-solving/ITimed";
import { laterStretches } from "../leg-solving/laterStretches";
import { stretchesOf } from "../leg-solving/stretchesOf";
import { statementInterval } from "../schedule-setting/statementInterval";
import { prepareGoalPairs } from "../statement-measuring/prepareGoalPairs";
import { strikesOf } from "../strike-resolving/strikesOf";
import type { IPoseSolids } from "./IPoseSolids";
import { solidsOf } from "./solidsOf";

/**
 * Prepare to tell which solids a pose of a movement has to keep apart, for any second of it.
 *
 * A pair counts where something of it may move. One with a body whose movement a later step finds is
 * left to that step, because the place at which it stands now is not the one that is played. A pair
 * that a goal keeps outside of each other behind their touch is asked by that goal alone.
 *
 * @param gaps Pairs that came too near before, with the gaps that they are asked to keep.
 */
export function solidsAt(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  gaps: readonly IKeptGap[],
): SolidsAt {
  const { passes, staging, schedule, steps } = timed;
  const skipSolids: boolean = gaps.length === 0 &&
    !needsSolids(staging, "measure");
  if (skipSolids) return () => null;
  let bound: {
    readonly first: Int32Array;
    readonly bodies: AutoMovieKinematicsClearanceMeasuring.IPrepared["bodies"];
    readonly reader: AutoMovieKinematicsClearanceMeasuring.IReader | null;
    readonly explicitPairs: ReturnType<typeof prepareGoalPairs>;
  } | null = null;
  const explicitStatements: Set<number> = new Set();
  // A goal belongs to a single instant. Its selected links depend on this
  // schedule and its holders, never on the candidate pose at that instant.
  const strikes = new Map<number, ReturnType<typeof strikesOf>>();
  // Once the clock is resolved an instant adds no shape, and measure goals
  // name pairs here without establishing any frame contact or holder.
  let meetings: number[] | undefined = [];
  const relations: ITimed["staging"]["statements"][number][] = [];
  let hasSolid = false;
  for (let number: number = 0; number < staging.statements.length; ++number) {
    const { statement, sets } = staging.statements[number]!;
    if (statement.type === "relation") relations.push(staging.statements[number]!);
    if (statement.type === "meeting") {
      meetings?.push(number);
      if (statement.law.type === "solid") hasSolid = true;
    } else if (statement.type !== "instant" &&
      !(statement.type === "goal" && statement.aim.type === "measure"))
      meetings = undefined;
    if (
      statement.type === "goal" &&
      statement.aim.type === "measure" &&
      (statement.aim.measure.type === "clearance" ||
        statement.aim.measure.type === "inside") &&
      sets.length >= 2
    )
      explicitStatements.add(number);
  }
  return (second, side, open, alternate, tell, known) => {
    const moves: ReadonlySet<number> = new Set(
      open.filter(({ root, coordinates }) => root || coordinates.length > 0).map(
        ({ body }) => body,
      ),
    );
    if (moves.size === 0 && explicitStatements.size === 0) return null;
    const active: Int32Array = hasSolid || explicitStatements.size > 0
      ? known?.staging === staging && known.seconds === schedule.seconds && known.second === second
        ? known.present
        : activeAt(staging, schedule.seconds, second)
      : EMPTY;
    let hasExplicit: boolean = false;
    if (explicitStatements.size > 0) {
      for (let i: number = 0; i < active.length; ++i) {
        if (explicitStatements.has(active[i]!)) {
          hasExplicit = true;
          break;
        }
      }
    }
    if (moves.size === 0 && !hasExplicit) return null;
    bound ??= bind();
    if (bound.reader === null) return null;
    const isNow = (
      { interval: { start, end } }: Pick<IKeptGap, "interval">,
    ): boolean => start <= second &&
      second <= end;
    const step: number = steps.findIndex((_, number) =>
      stretchesOf(timed, number).some(
        (one) => moves.has(one.body) && isNow(one),
      ),
    );
    // A body whose own movement begins at this second is still where somebody else has it before.
    const goesOn = ({ interval: { start, end } }: Pick<IKeptGap, "interval">): boolean =>
      start === end || (side === "left" ? start < second : second < end);
    const later: ReadonlySet<number> = new Set(
      step === -1
        ? []
        : laterStretches(timed, step).filter((one) => isNow(one) && goesOn(one) && !moves.has(one.body)).map(
            ({ body }) => body,
          ),
    );
    const { first, reader, explicitPairs } = bound;
    const extra: AutoMovieKinematicsStatementMeasuring.ISolidPair[] = [];
    const required: Set<number> = new Set();
    if (hasExplicit) {
      for (let i: number = 0; i < active.length; ++i) {
        const number: number = active[i]!;
        if (!explicitStatements.has(number)) continue;
        const list = explicitPairs(number, second, side);
        if (list.length === 0) continue;
        for (let k: number = 0; k < list.length; ++k) extra.push(list[k]!);
        required.add(number);
      }
    }
    // A goal can close an initially distant pair. Keep its existing clearance law
    // throughout that approach, even when the broad phase sees only the starting pose.
    // The goal names the pair without adding any lower bound of its own.
    const linkOf = (
      global: number,
    ): AutoMovieKinematicsClearanceMeasuring.INamed["a"] => {
      const body: number = bodyOfLink(first, global);
      return { body, link: global - first[body]! };
    };
    const named: AutoMovieKinematicsClearanceMeasuring.INamed[] = gaps.filter(
      isNow,
    );
    for (const { pair } of extra)
      named.push({ a: linkOf(pair.a), b: linkOf(pair.b), gap: -Infinity });
    const { findings, ...base } = reader.at({
      second,
      side,
      named,
      ...(alternate?.size && { alternate }),
    });
    const report = tell ?? passes.tell;
    for (const finding of findings) report(finding, second);
    // A touch that lasts states on which side the pair stays. Its shapes alone would part it on the nearer one.
    const kept: readonly (readonly [number, number])[] = (timed.touches ?? []).flatMap((
      { outside, a, b },
    ): readonly (readonly [number, number])[] =>
      outside !== undefined && isNow({ interval: statementInterval(staging, schedule.seconds, outside) })
        ? [[first[a.body]! + a.link, first[b.body]! + b.link]]
        : []);
    // A fully placed world strike follows its own way up to the first obstruction. Asking the
    // pose at the target to avoid that very pair would steer the approach before
    // the impact. The crossing reader still measures the whole way. Keep every
    // explicit gap, including a clearance goal that names the same two links.
    let hits: Map<number, Set<number>> | undefined;
    if (hasSolid && base.pairs.length > 0)
      for (const number of active) {
        const { statement, frames } = staging.statements[number]!;
        if (statement.type !== "goal" || statement.aim.type !== "frame" ||
          frames[0]?.type !== "fixed" || frames[0].body !== -1) continue;
        // With an open direction the surface itself can decide the missing
        // coordinate. Keep it in the solve, including at the target second.
        const { hold } = statement.aim;
        if ((["x", "y", "z"] as const).some((axis) => {
          const direction = hold?.[axis];
          return direction !== undefined && (direction.type !== "held" || typeof direction.value !== "number");
        })) continue;
        let selected = strikes.get(number);
        if (selected === undefined) {
          selected = strikesOf(timed, number);
          strikes.set(number, selected);
        }
        for (const { a, b, meeting } of selected) {
          if (meeting === undefined) continue;
          const law = staging.statements[meeting]!.statement;
          if (law.type !== "meeting" || law.law.type !== "solid") continue;
          const one = first[a.body]! + a.link;
          const other = first[b.body]! + b.link;
          const key = Math.min(one, other) * base.bodies.links.length +
            Math.max(one, other);
          hits ??= new Map();
          const found = hits.get(meeting);
          if (found) found.add(key);
          else hits.set(meeting, new Set([key]));
        }
      }
    const pairs: AutoMovieKinematicsStatementMeasuring.ISolids["pairs"] = kept.length === 0 && hits === undefined
      ? base.pairs
      : base.pairs.filter(({ pair, statement }) => {
          const matches = (one: number, other: number): boolean =>
            (pair.a === one && pair.b === other) || (pair.a === other && pair.b === one);
          if (kept.some(([one, other]) => matches(one, other))) return false;
          if (statement === null || !hits?.get(statement)?.has(
            Math.min(pair.a, pair.b) * base.bodies.links.length + Math.max(pair.a, pair.b),
          )) return true;
          const selected = (
            { a, b }: AutoMovieKinematicsClearanceMeasuring.INamed,
          ): boolean =>
            matches(first[a.body]! + a.link, first[b.body]! + b.link);
          return named.some(selected);
        });
    const merged: AutoMovieKinematicsStatementMeasuring.ISolids =
      extra.length === 0 && pairs === base.pairs
        ? base
        : { ...base, pairs: [...pairs, ...extra] };
    const solids = solidsOf(merged, first, moves, later, required);
    return solids === null ? null : { solids, first };
  };

  function bind(): NonNullable<typeof bound> {
    const { prepared } = prepareSolids(timed);
    const isBare: boolean = prepared.bodies.links.every(
      ({ solids }) => solids.length === 0,
    );
    const explicitPairs = prepareGoalPairs(timed, prepared, relations);
    return {
      first: prepared.first,
      bodies: prepared.bodies,
      explicitPairs,
      reader: isBare
        ? null
        : passes.readClearances({
            staging, schedule, pieces, prepared,
            ...(meetings !== undefined && { meetings }),
          }),
    };
  }
}

const EMPTY = new Int32Array(0);

/** Tells which solids a pose has to keep apart, or `null` where there are none. */
type SolidsAt = (
  second: number,
  side: AutoMovieCompilerSide,
  open: readonly IAutoMovieResolvedPart.IUnknown[],
  alternate?: ReadonlySet<number>,
  tell?: ITimed["passes"]["tell"],
  /** The unfiltered rows on this clock include both borders. Pair reads still have a side. */
  known?: {
    readonly staging: ITimed["staging"];
    readonly seconds: Float64Array;
    readonly second: number;
    readonly present: Int32Array;
  },
) => IPoseSolids | null;
