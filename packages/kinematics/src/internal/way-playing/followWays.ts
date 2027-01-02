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
import { bodiesRead } from "../frame-owners/bodiesRead";
import { frameBends } from "../frame-owners/frameBends";
import { lateBends } from "../frame-owners/lateBends";
import { prepareUnmoved } from "../frame-owners/prepareUnmoved";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { requestedInstants } from "../leg-solving/requestedInstants";
import type { IRootSection } from "../root-carrying/IRootSection";
import { rootSections } from "../root-carrying/rootSections";
import { statementInterval } from "../schedule-setting/statementInterval";
import type { ILedWay } from "./ILedWay";
import type { IPlayedWay } from "./IPlayedWay";
import { boundWay } from "./boundWay";

/**
 * Follow each declared way through the world with the frame in which it is stated.
 *
 * A way in a frame that rests stays its own cubic. One in a frame that moves is read from the
 * movement and written within the tolerance of the staging, between two readings too where `boundWay` has a bound. A
 * way whose frame moves as it did is taken over.
 *
 * @param pieces The movement that is checked, for the frames that move.
 * @param last An earlier movement of the same staging at the same seconds with its ways, or `null`.
 */
export function followWays(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  last: { readonly pieces: readonly IAutoMovieResolvedPieces[]; readonly ways: readonly ILedWay[] } | null,
): IAutoMovieStagingResult<readonly ILedWay[]> {
  if (timed.ways.length === 0) return { success: true, value: [] };
  const { staging } = timed;
  const known: ReadonlyMap<IPlayedWay, ILedWay> = new Map(
    last?.ways.map((one) => [one.played, one]),
  );
  const isUnmoved: ReturnType<typeof prepareUnmoved> = prepareUnmoved(
    staging,
    last?.pieces ?? [],
    pieces,
  );
  let sections: readonly IRootSection[] | undefined;
  let byBody: ReadonlyMap<number, readonly number[]> | undefined;
  const statementsByBody = (): ReadonlyMap<number, readonly number[]> =>
    (byBody ??= indexStatementsByBody(staging));
  const led: ILedWay[] = [];
  for (const played of timed.ways) {
    const before: ILedWay | undefined = known.get(played);
    if (before !== undefined && isUnmoved(bodiesRead(staging, played.way.in))) {
      before.told.forEach((one) => timed.passes.tell(...one));
      led.push(before);
      continue;
    }
    const told: Parameters<IPasses["tell"]>[] = [];
    const tell: IPasses["tell"] = (...one) => {
      told.push(one);
      timed.passes.tell(...one);
    };
    const { way, passes } = played;
    const place: ReturnType<typeof placeWay> = placeWay(
      { ...timed, passes: { ...timed.passes, tell } },
      pieces,
      sections ??= rootSections(timed, true),
      played,
      statementsByBody,
    );
    if (!place.success) return place;
    led.push({
      played,
      wanted: {
        statement: way.statement,
        target: 0,
        ...place.value,
        ...(passes === undefined || passes.length === 0 ? {} : { bends: passes }),
      },
      told,
    });
  }
  return { success: true, value: led };
}

type IPlaced = Pick<AutoMovieKinematicsBaseChecking.IWanted, "place" | "attitude">;

/** Write a way in the world. */
function placeWay(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  sections: readonly IRootSection[],
  played: IPlayedWay,
  statementsByBody: () => ReadonlyMap<number, readonly number[]>,
): IAutoMovieStagingResult<IPlaced> {
  if (played.carried) return { success: true, value: played.carried };
  const { way, interval, place, attitude } = played;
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
  if (within.value === null) return moveWay(timed, pieces, played, statementsByBody);
  return {
    success: true,
    value: {
      place: moveCurve(place, within.value),
      attitude: attitude === null ? null : moveCurve(attitude, within.value),
    },
  };
}

function indexStatementsByBody(
  staging: ITimed["staging"],
): ReadonlyMap<number, readonly number[]> {
  const map = new Map<number, number[]>();
  for (let number: number = 0; number < staging.statements.length; ++number) {
    const { frames } = staging.statements[number]!;
    let seen: Set<number> | undefined;
    for (let i: number = 0; i < frames.length; ++i) {
      const bodies = bodiesOfFrame(frames[i]!);
      for (let j: number = 0; j < bodies.length; ++j) {
        const body: number = bodies[j]!;
        if (seen?.has(body)) continue;
        let list = map.get(body);
        if (list === undefined) {
          list = [];
          map.set(body, list);
        }
        list.push(number);
        seen ??= new Set();
        seen.add(body);
      }
    }
  }
  return map;
}

/** Write a way in the world that is stated in a frame that moves. */
function moveWay(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  played: IPlayedWay,
  statementsByBody: () => ReadonlyMap<number, readonly number[]>,
): IAutoMovieStagingResult<IPlaced> {
  const { way, interval, place, attitude, bends } = played;
  const { staging, schedule } = timed;
  const bounds: ReturnType<typeof boundWay> = boundWay(timed, pieces, played);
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
  // The frame may be made of held things, so every second counts at which a relation begins or ends.
  const named: ReadonlySet<number> = new Set(bodiesOfFrame(way.in));
  const borders: number[] = [];
  if (named.size > 0) {
    const byBody = statementsByBody();
    const seen = named.size > 1 ? new Set<number>() : undefined;
    for (const body of named) {
      const list = byBody.get(body);
      if (list === undefined) continue;
      for (let i: number = 0; i < list.length; ++i) {
        const number: number = list[i]!;
        if (seen !== undefined) {
          if (seen.has(number)) continue;
          seen.add(number);
        }
        const held = statementInterval(staging, schedule.seconds, number);
        borders.push(held.start, held.end);
      }
    }
  }
  const wanted: ReturnType<typeof fitMotion> = fitMotion({
    interval,
    bends: frameBends(
      staging,
      schedule.seconds,
      pieces,
      [way.in],
      interval,
      [
        ...bends,
        ...lateBends(borders, [way.in]),
        ...bounds?.knots ?? [],
        ...requestedInstants(timed.passes),
      ],
    ),
    read,
    ...(bounds === null ? {} : { bound: bounds.bound }),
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
    ...(wanted.warnings?.length ? { warnings: wanted.warnings } : {}),
  };
}
