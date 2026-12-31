import {
  AutoMovieGeometryCounterRandomOperations,
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import { statementInterval } from "../least-work/statementInterval";
import { prepareCutNormal } from "../normal-drawing/prepareCutNormal";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { takeStaged } from "../staged-answers/takeStaged";
import type { IDrawnUse } from "./IDrawnUse";
import { scalarPieces } from "./scalarPieces";

function statementsByUnknownBody(
  reads: IAutoMovieResolvedReads,
  body: number,
): readonly number[] {
  const list: number[] = [];
  for (let one: number = 0; one < reads.statements.length; ++one) {
    const { unknowns } = reads.statements[one]!;
    for (let i: number = 0; i < unknowns.length; ++i) {
      if (unknowns[i]!.body === body) {
        list.push(one);
        break;
      }
    }
  }
  return list;
}

/**
 * Draw a change of the pose for every joint and slide of a body.
 *
 * Each coordinate has one number for each wish that reads it, or for every wish of the body when
 * none reads it, or one number in the middle of the manner when the body has no wish. While a
 * wish holds, the number stays, and wishes that overlap keep the number of the first. Between two
 * of them the way is `3u² - 2u³`, so it rests at each wish and never leaves both numbers.
 *
 * At the begin and at the end of the manner the change is 0. A wish that already holds there
 * leaves it 0 as long as it holds, unless the movement itself begins or ends there.
 *
 * A number follows from the seed and from the names of the wish, the body and the coordinate. The
 * spread only scales it. So no other statement changes a draw.
 *
 * @param movement The seconds that the movement of the body covers.
 * @param findings Gets what keeps it from being drawn. Nothing is then drawn.
 */
export function drawManner(
  props: AutoMovieKinematicsMotionAddition.IProps,
  number: number,
  movement: (body: number) => IAutoMovieMotionInterval | null,
  findings: StagedFinding[],
): readonly IDrawnUse[] {
  const { staging } = props;
  const read: IAutoMovieResolvedStatement = staging.statements[number]!;
  const { statement } = read;
  const span: IAutoMovieMotionInterval | null = statementInterval(
    props.staging.statements[number]!,
    props.schedule,
  );
  if (
    statement.type !== "manner" ||
    statement.seed === undefined ||
    !statement.shift?.free ||
    span === null ||
    span.start === span.end
  )
    return [];
  const { of } = statement;
  const seed: number = statement.seed;
  const free: number = statement.shift.free;
  const body: number = read.bodies[0]!;
  const whole: IAutoMovieMotionInterval | null = movement(body);
  if (whole === null) return [];
  const { id, rig } = staging.bodies[body]!;
  const reads: IAutoMovieResolvedReads | null = props.reads ?? takeStaged(
    AutoMovieKinematicsStatementReads.find({ staging }),
    findings,
  );
  if (reads === null) return [];

  const named: readonly number[] = of === undefined
    ? statementsByUnknownBody(reads, body)
    : Array.from(read.statements);
  const wishes: readonly IWish[] = named.flatMap((one): readonly IWish[] => {
    const { address, rank } = staging.statements[one]!;
    if (rank === null) return [];
    const unknown = reads.statements[one]!.unknowns.find((other) => other.body === body);
    const lasts: IAutoMovieMotionInterval | null = unknown === undefined
      ? null
      : statementInterval(props.staging.statements[one]!, props.schedule);
    if (!lasts || lasts.start > span.end || lasts.end < span.start) return [];
    const key: string = JSON.stringify([address.path, address.passes]);
    return [{ ...lasts, key, keyHash: hash(key), coordinates: new Set(unknown!.coordinates) }];
  }).sort((a, b) => a.start - b.start || (a.key < b.key ? -1 : 1));
  const wishesByCoordinate: Map<number, IWish[]> = new Map();
  for (let i: number = 0; i < wishes.length; ++i) {
    const wish: IWish = wishes[i]!;
    for (const coordinate of wish.coordinates) {
      let list = wishesByCoordinate.get(coordinate);
      if (list === undefined) {
        list = [];
        wishesByCoordinate.set(coordinate, list);
      }
      list.push(wish);
    }
  }
  const middle: number = (span.start + span.end) / 2;
  const aloneKey: string = JSON.stringify([read.address.path, read.address.passes]);
  const alone: IHold = {
    key: aloneKey,
    keyHash: hash(aloneKey),
    start: middle,
    end: middle,
  };
  let drawNormal: ((draw: number) => number) | null = null;
  const fallbackHolds: readonly IHold[] = joinHolds(
    wishes.length > 0 ? wishes : [alone],
  );

  return rig.coordinates.flatMap(
    ({ of: joint, axis, motion }, coordinate): readonly IDrawnUse[] => {
      if (motion === "channel") return [];
      const own: readonly IWish[] | undefined = wishesByCoordinate.get(coordinate);
      const holds: readonly IHold[] =
        own !== undefined && own.length > 0 ? joinHolds(own) : fallbackHolds;
      const name: number = hash(JSON.stringify([id, joint, axis]));
      return [
        {
          body,
          coordinate,
          curve: draw(
            holds,
            ({ keyHash }) => {
              if (drawNormal === null) drawNormal = prepareCutNormal(-MOST, MOST);
              return (
                free *
                drawNormal(
                  AutoMovieGeometryMath.seededValue(SPREAD, seed, keyHash, name),
                )
              );
            },
          ),
        },
      ];
    },
  );

  function hash(text: string): number {
    return AutoMovieGeometryCounterRandomOperations.hashFnv1a32(text);
  }

  /** Let each number stay until all wishes that overlap with its own have ended. */
  function joinHolds(all: readonly IHold[]): readonly IHold[] {
    const holds: IHold[] = [];
    for (const one of all) {
      const last: IHold | undefined = holds.at(-1);
      if (last === undefined || one.start > last.end) holds.push(one);
      else holds[holds.length -
        1] =
        { ...last, end: Math.max(last.end, one.end) };
    }
    return holds;
  }

  function draw(
    holds: readonly IHold[],
    numberOf: (hold: IHold) => number,
  ): IAutoMovieStagedCurve {
    const { start, end } = span!;
    const times: number[] = [start];
    const coefficients: number[] = [];
    let before: number = 0;
    for (const hold of holds) {
      const still: boolean = (hold.start <= start &&
        start > whole!.start) ||
        (hold.end >= end &&
        end < whole!.end);
      const value: number = still ? 0 : numberOf(hold);
      go(Math.max(start, hold.start), value);
      go(Math.min(end, hold.end), value);
    }
    go(end, 0);
    return scalarPieces(times, coefficients);

    function go(second: number, value: number): void {
      const seconds: number = second - times[times.length - 1]!;
      if (seconds > 0) {
        const cubic: Float64Array = new Float64Array(4);
        AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
          cubic,
          0,
          seconds,
          before,
          0,
          value,
          0,
        );
        coefficients.push(...cubic);
        times.push(second);
      }
      before = value;
    }
  }
}

/** The seconds in which one number stays, with what it is drawn for. */
interface IHold {
  readonly key: string;
  readonly keyHash: number;
  readonly start: number;
  readonly end: number;
}

/** A wish that the body takes part in. */
interface IWish extends IHold {
  /** The coordinates of the body that it reads. */
  readonly coordinates: ReadonlySet<number>;
}

/** Tells these draws from others of the same seed. */
const SPREAD: number = 0x73707264;

/** Standard deviations beyond which no free draw lies. */
const MOST: number = 2;
