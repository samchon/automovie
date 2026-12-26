import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryRigReadingOperations as Reading,
  AutoMovieGeometryRotationVectorOperations,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  AutoMovieResolvedNumbers,
  IAutoMovieDirections,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { AutoMovieKinematicsNumberWriting } from "../../services/AutoMovieKinematicsNumberWriting";
import type { IMoving } from "../frame-moving/IMoving";
import { frameFromDirections } from "../frame-moving/frameFromDirections";
import { restMotion } from "../frame-moving/restMotion";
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
  for (const [index, name] of Reading.DIRECTION_NAMES.entries()) {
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
    return { bends, at: () => still };
  }
  return {
    bends,
    at: (second, side) => {
      const values: Float64Array = six.slice();
      const rates: Float64Array = new Float64Array(6);
      for (const [index, curve] of curves)
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, values, rates, index);
      // The turn is one vector, whose rate is the turning speed only through this matrix.
      const jacobian: Float64Array = new Float64Array(9);
      const { radians } = AutoMovieGeometryMath;
      const at: IAutoMovieRigidTransform = frameFromDirections(values);
      const { x, y, z, w } = at.rotation;
      AutoMovieGeometryRotationVectorOperations.leftJacobianOfTurn(
        radians(values[3]!), radians(values[4]!), radians(values[5]!), [x, y, z, w], 0, jacobian, 0,
      );
      const turning = (row: number): number =>
        jacobian[3 * row]! * rates[3]! + jacobian[3 * row + 1]! * rates[4]! + jacobian[3 * row + 2]! * rates[5]!;
      return {
        at,
        velocity: {
          linear: { x: rates[0]!, y: rates[1]!, z: rates[2]! },
          angular: { x: turning(0), y: turning(1), z: turning(2) },
        },
      };
    },
  };
}

/** Where the second frame of a relation is in its first one. */
interface IHold {
  /** Seconds at which a held number bends. Empty where all six stay as they are. */
  readonly bends: readonly number[];

  /** Where it is, and how it moves there. */
  readonly at: (second: number, side: AutoMovieCompilerSide) => IMoving;
}
