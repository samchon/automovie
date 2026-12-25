import type {
  AutoMovieCompilerSide,
  AutoMovieStagingRank,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { IKeptGap } from "../edge-passing/IKeptGap";
import { needsSolids } from "../edge-passing/needsSolids";
import { prepareSolids } from "../edge-passing/prepareSolids";
import { activeAt } from "../frame-moving/activeAt";
import { linksOfPart } from "../frame-owners/linksOfPart";
import type { ITimed } from "../leg-solving/ITimed";
import { laterStretches } from "../leg-solving/laterStretches";
import { stretchesOf } from "../leg-solving/stretchesOf";
import type { IPoseSolids } from "./IPoseSolids";
import { solidsOf } from "./solidsOf";

/**
 * Prepare to tell which solids a pose of a movement has to keep apart, for any second of it.
 *
 * A pair counts where something of it may move. One with a body whose movement a later step finds is
 * left to that step, because the place at which it stands now is not the one that is played.
 *
 * @param gaps Pairs that came too near before, with the gaps that they are asked to keep.
 */
export function solidsAt(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  gaps: readonly IKeptGap[],
): SolidsAt {
  const { passes, staging, schedule, steps } = timed;
  const skipSolids: boolean = gaps.length === 0 && !needsSolids(staging);
  let bound: {
    readonly first: Int32Array;
    readonly bodies: AutoMovieKinematicsClearanceMeasuring.IPrepared["bodies"];
    readonly reader: AutoMovieKinematicsClearanceMeasuring.IReader | null;
  } | null = null;
  return (second, side, open) => {
    if (skipSolids) return null;
    const moves: ReadonlySet<number> = new Set(
      open.filter(({ root, coordinates }) => root || coordinates.length > 0).map(
        ({ body }) => body,
      ),
    );
    const active: Int32Array = activeAt(staging, schedule.seconds, second);
    const hasExplicit: boolean = Array.from(active).some((number) => {
      const { statement, sets } = staging.statements[number]!;
      return (
        statement.type === "goal" &&
        statement.aim.type === "measure" &&
        (statement.aim.measure.type === "clearance" ||
          statement.aim.measure.type === "inside") &&
        sets.length >= 2
      );
    });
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
    const later: ReadonlySet<number> = new Set(
      step === -1
        ? []
        : laterStretches(timed, step).filter((one) => isNow(one) && !moves.has(one.body)).map(
            ({ body }) => body,
          ),
    );
    const { first, bodies, reader } = bound;
    const base: AutoMovieKinematicsStatementMeasuring.ISolids = reader.at({
      second,
      side,
      named: gaps.filter(isNow),
    });
    const extra: AutoMovieKinematicsStatementMeasuring.ISolidPair[] = [];
    const required: Set<number> = new Set();
    for (const number of active) {
      const resolved = staging.statements[number]!;
      const { statement, sets } = resolved;
      if (
        statement.type !== "goal" ||
        statement.aim.type !== "measure" ||
        (statement.aim.measure.type !== "clearance" &&
          statement.aim.measure.type !== "inside") ||
        sets.length < 2
      )
        continue;
      const type: "apart" | "inside" = statement.aim.measure.type === "inside"
        ? "inside"
        : "apart";
      const rank: AutoMovieStagingRank = resolved.rank ?? 0;
      const [ones, others] = sets.slice(0, 2).map(({ parts }) =>
        parts.flatMap((part) =>
          linksOfPart(staging.bodies[part.body]!.rig, part)
            .map((link) => first[part.body]! + link)
            .filter((link) => bodies.links[link]!.solids.length > 0),
        ),
      );
      for (const a of ones!)
        for (const b of others!)
          if (a !== b) {
            extra.push({
              pair: { type, a, b, gap: 0 },
              statement: number,
              rank,
            });
            required.add(number);
          }
    }
    const merged: AutoMovieKinematicsStatementMeasuring.ISolids =
      extra.length === 0 ? base : { ...base, pairs: [...base.pairs, ...extra] };
    const solids = solidsOf(merged, first, moves, later, required);
    return solids === null ? null : { solids, first };
  };

  function bind(): NonNullable<typeof bound> {
    const { prepared } = prepareSolids(timed);
    const isBare: boolean = prepared.bodies.links.every(
      ({ solids }) => solids.length === 0,
    );
    return {
      first: prepared.first,
      bodies: prepared.bodies,
      reader: isBare
        ? null
        : passes.readClearances({ staging, schedule, pieces, prepared }),
    };
  }
}

/** Tells which solids a pose has to keep apart, or `null` where there are none. */
type SolidsAt = (
  second: number,
  side: AutoMovieCompilerSide,
  open: readonly IAutoMovieResolvedPart.IUnknown[],
) => IPoseSolids | null;
