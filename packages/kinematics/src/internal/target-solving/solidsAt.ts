import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IKeptGap } from "../edge-passing/IKeptGap";
import { prepareSolids } from "../edge-passing/prepareSolids";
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
  let bound: { readonly first: Int32Array; readonly reader: AutoMovieKinematicsClearanceMeasuring.IReader | null } | null = null;
  return (second, side, open) => {
    const moves: ReadonlySet<number> = new Set(
      open.filter(({ root, coordinates }) => root || coordinates.length > 0).map(
        ({ body }) => body,
      ),
    );
    if (moves.size === 0) return null;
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
    const { first, reader } = bound;
    const solids = solidsOf(
      reader.at({ second, side, named: gaps.filter(isNow) }),
      first,
      moves,
      later,
    );
    return solids === null ? null : { solids, first };
  };

  function bind(): NonNullable<typeof bound> {
    const { prepared } = prepareSolids(timed);
    const isBare: boolean = prepared.bodies.links.every(
      ({ solids }) => solids.length === 0,
    );
    return {
      first: prepared.first,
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
