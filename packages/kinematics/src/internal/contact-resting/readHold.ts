import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryRigReadingOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  AutoMovieResolvedNumbers,
  IAutoMovieDirections,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { AutoMovieKinematicsNumberWriting } from "../../services/AutoMovieKinematicsNumberWriting";
import type { IMoving } from "../frame-moving/IMoving";
import { frameFromDirections } from "../frame-moving/frameFromDirections";
import { motionFromDirections } from "../frame-moving/motionFromDirections";
import { restMotion } from "../frame-moving/restMotion";
import type { IFrameRates } from "../least-work/IFrameRates";
import type { INumberRates } from "../least-work/INumberRates";
import { numberRates } from "../least-work/numberRates";
import { standRates } from "../least-work/standRates";
import { turnVariation } from "../least-work/turnVariation";
import { placesOfHold } from "./placesOfHold";

/**
 * Read the six numbers at which a relation holds its second frame in the first one.
 *
 * It is `null` when the relation leaves a direction free, when it keeps one from a moment
 * whose pose is not known, or when no key of a number ever comes.
 *
 * @param seconds The second of each moment.
 * @param had The six numbers that the relation had at the moment from which it keeps some,
 *   or `null` when that is not known.
 */
export function readHold(
  staging: IAutoMovieResolvedStaging,
  seconds: Float64Array,
  relation: number,
  had: Float64Array | null,
): IHold | null {
  const { from, to, moments } = staging.statements[relation]!;
  const hold: AutoMovieResolvedNumbers<IAutoMovieDirections> = placesOfHold(
    staging,
    relation,
  );
  const six: Float64Array = new Float64Array(6);
  const curves: (readonly [index: number, curve: IAutoMovieStagedCurve])[] = [];
  const bends: number[] = [];
  // Both moments of the interval stand before those of the directions.
  let next: number = 2;
  for (const [index, name] of AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES.entries()) {
    const direction = hold[name];
    if (direction === undefined) continue;
    if (direction.type === "kept" && had !== null) {
      ++next;
      six[index] = had[index]!;
    } else if (direction.type !== "held") return null;
    else if (typeof direction.value === "number") six[index] = direction.value;
    else {
      const keys: readonly number[] = Array.from(
        moments.subarray(next, (next += direction.value.keys.length)),
        (one) => seconds[one]!,
      );
      const begin: number = seconds[from]!;
      const curve: IAutoMovieStagedCurve | null = AutoMovieKinematicsNumberWriting.write(
        {
          scalar: direction.value,
          seconds: keys,
          interval: {
            start: begin,
            end: seconds[to]! > begin ? seconds[to]! : begin + 1,
          },
        },
      );
      if (curve === null) return null;
      curves.push([index, curve]);
      bends.push(...curve.times);
    }
  }
  if (curves.length === 0) {
    const still: IMoving = restMotion(frameFromDirections(six));
    return {
      bends,
      at: () => still,
      rates: () => standRates(AutoMovieGeometryVector3.length(still.at.position)),
    };
  }
  const values: Float64Array = new Float64Array(six);
  const rates: Float64Array = new Float64Array(6);
  return {
    bends,
    at: (second, side) => {
      for (const [index, curve] of curves)
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, values, rates, index);
      return motionFromDirections(values, rates);
    },
    rates: (part) => {
      const rows: Float64Array[] = Array.from(six, (value) => Float64Array.of(Math.abs(value), 0, 0, 0, 0));
      for (const [index, curve] of curves) {
        const one: INumberRates | null = numberRates(curve, 0, part);
        if (one === null) return "shorter";
        rows[index] = one.rates;
      }
      const vector: Float64Array = lengthsOf(rows.slice(3));
      return {
        place: lengthsOf(rows.slice(0, 3)),
        turn: turnVariation(vector.map((degrees) => AutoMovieGeometryMath.radians(degrees))),
      };
    },
  };
}

/** Bound a vector and its rates by those of its numbers. */
function lengthsOf(rows: readonly Float64Array[]): Float64Array {
  return Float64Array.from({ length: 5 }, (_, order) =>
    Math.sqrt(rows.reduce((sum, row) => sum + row[order]! * row[order]!, 0)));
}

/** Where the second frame of a relation is in its first one. */
interface IHold {
  /** Seconds at which a held number bends. Empty where all six stay as they are. */
  readonly bends: readonly number[];

  /** Where it is, and how it moves there. */
  readonly at: (second: number, side: AutoMovieCompilerSide) => IMoving;

  /** Bounds of its place and turn over a part. */
  readonly rates: (part: IAutoMovieMotionInterval) => IFrameRates | "shorter";
}
