import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { fitMotion } from "../curve-writing/fitMotion";
import { moveCurve } from "../curve-writing/moveCurve";
import { readFrameCurves } from "../curve-writing/readFrameCurves";
import { locateStatement } from "../finding-placing/locateStatement";
import { tellAt } from "../finding-placing/tellAt";
import type { IMoving } from "../frame-moving/IMoving";
import { WORLD } from "../frame-moving/WORLD";
import { carryMotion } from "../frame-moving/carryMotion";
import { frameMotion } from "../frame-moving/frameMotion";
import { relativeMotion } from "../frame-moving/relativeMotion";
import { standingFrame } from "../frame-moving/standingFrame";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { lateBends } from "../frame-owners/lateBends";
import type { ITimed } from "../leg-solving/ITimed";
import type { IRootSection } from "../root-carrying/IRootSection";
import { rootSections } from "../root-carrying/rootSections";
import { statementInterval } from "../schedule-setting/statementInterval";
import type { IPlayedWay } from "./IPlayedWay";

/**
 * Tell where each declared way leads its frame in the world, for the check.
 *
 * A way in a frame that rests stays its own cubic. One in a frame that moves is read from the
 * movement and written within the tolerance of the staging.
 *
 * @param pieces The movement that is checked, for the frames that move.
 */
export function wantedWays(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
): IAutoMovieStagingResult<readonly AutoMovieKinematicsBaseChecking.IWanted[]> {
  const sections: readonly IRootSection[] = timed.ways.length === 0
    ? []
    : rootSections(timed, true);
  const wanted: AutoMovieKinematicsBaseChecking.IWanted[] = [];
  for (const played of timed.ways) {
    const { way, interval, place, attitude, passes } = played;
    const bends: Pick<AutoMovieKinematicsBaseChecking.IWanted, "bends"> =
      passes === undefined || passes.length === 0 ? {} : { bends: passes };
    const within: IAutoMovieStagingResult<IAutoMovieRigidTransform | null> = standingFrame(
      {
        timed,
        sections,
        frame: way.in,
        interval,
        pieces,
      },
    );
    if (!within.success) return within;
    if (within.value === null) {
      const moved: ReturnType<typeof moveWay> = moveWay(timed, pieces, played);
      if (!moved.success) return moved;
      wanted.push({ statement: way.statement, target: 0, ...moved.value, ...bends });
      continue;
    }
    wanted.push({
      statement: way.statement,
      target: 0,
      place: moveCurve(place, within.value),
      attitude: attitude === null ? null : moveCurve(attitude, within.value),
      ...bends,
    });
  }
  return { success: true, value: wanted };
}

/** Write a way in the world that is stated in a frame that moves. */
function moveWay(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { way, interval, place, attitude, bends }: IPlayedWay,
): IAutoMovieStagingResult<Pick<AutoMovieKinematicsBaseChecking.IWanted, "place" | "attitude">> {
  const { staging, schedule } = timed;
  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IAutoMovieStagingResult<ReturnType<typeof relativeMotion>> => {
    const frame: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
      timed,
      pieces,
      [way.in],
      second,
      side,
    );
    if (!frame.success) return frame;
    return {
      success: true,
      value: relativeMotion(
        WORLD,
        carryMotion(
          frame.value[0]!,
          readFrameCurves(place, attitude, second, side),
        ),
      ),
    };
  };
  // The frame may be made of held things, so every knot of the movement counts, and every
  // second at which a relation begins or ends.
  const named: readonly number[] = bodiesOfFrame(way.in);
  const borders: readonly number[] = staging.statements.flatMap((
    { frames },
    number,
  ) => {
    if (
      !frames.some((frame) => bodiesOfFrame(frame).some((body) => named.includes(body)))
    )
      return [];
    const held = statementInterval(staging, schedule.seconds, number);
    return [held.start, held.end];
  });
  const knots: readonly number[] = pieces.flatMap((one) => [
    one.interval.start,
    one.interval.end,
    ...[one.place, one.attitude, ...one.coordinates].flatMap((curve) => (curve === null ? [] : [...curve.times])),
  ]);
  const wanted: ReturnType<typeof fitMotion> = fitMotion({
    interval,
    bends: [...bends, ...lateBends([...borders, ...knots], [way.in])],
    read,
    tolerance: staging.staging.tolerance,
    name: "The frame of a way",
    tell: tellAt(
      timed.passes,
      locateStatement(
        staging.staging.statements,
        staging.statements[way.statement]!.address,
      ),
    ),
  });
  if (!wanted.success) return wanted;
  return {
    success: true,
    value: {
      place: wanted.value.place,
      attitude: attitude === null ? null : wanted.value.attitude,
    },
  };
}
