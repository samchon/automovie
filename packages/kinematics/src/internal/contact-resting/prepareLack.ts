import type {
  AutoMovieCompilerSide,
  AutoMovieStagingRank,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { prepareSolids } from "../edge-passing/prepareSolids";
import { readPose } from "../frame-moving/readPose";
import { followDelays } from "../frame-owners/followDelays";
import { linksOfPart } from "../frame-owners/linksOfPart";
import type { ITimed } from "../leg-solving/ITimed";
import { openOwnMoment } from "../target-solving/openOwnMoment";
import { waysAt } from "../way-playing/waysAt";

/**
 * Prepare to tell what a statement still lacks on a given pose, if it began at any second.
 *
 * It asks the one place that says what a statement means on a pose, so a distance, an angle, two
 * surfaces and two frames are all read alike. The statement is read as if it began at that second,
 * with the values that it has at its begin.
 *
 * Of a clearance the pairs of links count whose solids it names, each with all of its solids.
 *
 * @param pieces The movement that gives what the statement keeps from other moments.
 * @param statement Number of the goal or the relation.
 */
export function prepareLack(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  statement: number,
): LackOnPose {
  const { passes, staging, reads, schedule, ways } = timed;
  const resolved: IAutoMovieResolvedStatement = staging.statements[statement]!;
  const { from, sets } = resolved;
  const solids: AutoMovieKinematicsStatementMeasuring.ISolids | null = resolved.frames.length > 1 || sets.length < 2
    ? null
    : pairSets();
  const moments: ReadonlySet<number> = new Set(
    reads.statements[statement]!.values.map((one) => one.moment),
  );
  /** The movement at the moments from which the statement keeps something, by their seconds. */
  const before: Map<number, IAutoMovieStagingResult<IAutoMovieResolvedPose>> = new Map();

  return (pose, second, side) => {
    const seconds: Float64Array = schedule.seconds.slice();
    seconds[from] = second;
    const followed: ITimed = followDelays(
      timed,
      pieces,
      [statement],
      [second, ...Array.from(moments, (moment) => seconds[moment]!)],
      side,
    );
    // What it keeps from its own moment is met by any pose there.
    const opened: { readonly staging: IAutoMovieResolvedStaging; readonly active: Int32Array } = openOwnMoment(
      {
        staging: followed.staging,
        reads,
        seconds,
        second,
        active: Int32Array.of(statement),
      },
    );
    if (opened.active.length === 0) return { success: true, value: { m: null, deg: null } };
    const kept: AutoMovieKinematicsPoseSolve.IKept[] = [];
    for (const moment of moments) {
      const at: number = seconds[moment]!;
      if (at === second) continue;
      let then: IAutoMovieStagingResult<IAutoMovieResolvedPose> | undefined = before.get(at);
      if (then === undefined)
        before.set(at, (then = readPose({
          passes,
          staging,
          pieces,
          bodies: staging.bodies.keys(),
          second: at,
          side: "left",
        })));
      if (!then.success) return then;
      kept.push({ moment, pose: then.value });
    }
    // What cannot be read is told when the pose of the contact is solved.
    const { rows, drift } = AutoMovieKinematicsStatementMeasuring.measure({
      staging: passes.prepareSurfaces(opened.staging),
      statement,
      pose,
      second,
      side: "right",
      seconds,
      kept,
      ways: waysAt(ways, second, side),
      moved: [],
      rolled: [],
      solids,
      tracks: followed.tracks,
      bases: null,
      unknowns: [],
    }).value;

    const gapIn = (unit: "m" | "deg"): IGap | null => {
      let isAsked: boolean = false;
      let squares: number = 0;
      let change: number = 0;
      for (const [row, { value, least, most, rate, unit: own }] of rows.entries()) {
        if (own !== unit || (least === -Infinity && most === Infinity)) continue;
        isAsked = true;
        const [under, over]: readonly [number, number] = [
          least - value,
          value - most,
        ];
        if (under <= 0 && over <= 0) continue;
        const missing: number = Math.max(under, over);
        const moves: number = drift === null ? 0 : drift[row]! - rate;
        squares += missing * missing;
        change += missing * (over > under ? moves : -moves);
      }
      const left: number = Math.sqrt(squares);
      return isAsked ? { left, rate: left === 0 ? 0 : change / left } : null;
    };
    return { success: true, value: { m: gapIn("m"), deg: gapIn("deg") } };
  };

  /** Every link of the one group with every link of the other. */
  function pairSets(): AutoMovieKinematicsStatementMeasuring.ISolids {
    const { prepared: { bodies, first } } = prepareSolids(timed);
    const rank: AutoMovieStagingRank = resolved.rank ?? 0;
    const [ones, others] = sets.slice(0, 2).map(({ parts }) =>
      parts.flatMap((part) =>
        linksOfPart(staging.bodies[part.body]!.rig, part).map(
          (link) => first[part.body]! + link,
        ),
      ),
    );
    return {
      bodies,
      first,
      slack: 0,
      pairs: ones!.flatMap((a) =>
        others!.filter((b) => b !== a).map((b) => ({
          pair: { type: "apart" as const, a, b, gap: 0 },
          statement,
          rank,
        })),
      ),
    };
  }
}

/** What a contact still lacks at a second. */
interface IGap {
  /** How far everything that it asks in one unit is off, as one length or one angle. */
  readonly left: number;

  /** Its change per second while nobody goes there. */
  readonly rate: number;
}

/** Tells what a statement lacks on a pose, each `null` when it asks for nothing in that unit. */
type LackOnPose = (
  pose: IAutoMovieResolvedPose,
  second: number,
  side: AutoMovieCompilerSide,
) => IAutoMovieStagingResult<{ readonly m: IGap | null; readonly deg: IGap | null }>;
