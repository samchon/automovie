import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { IFrameRates } from "../least-work/IFrameRates";
import type { INumberRates } from "../least-work/INumberRates";
import { attitudeVariation } from "../least-work/attitudeVariation";
import { curveVariation } from "../least-work/curveVariation";
import { lawVariation } from "../least-work/lawVariation";
import { turnVariation } from "../least-work/turnVariation";
import type { ILedCoordinate } from "../rig-asking/ILedCoordinate";
import type { IClipRow } from "./IClipRow";
import type { IPlayedRates } from "./IPlayedRates";
import { STILL_RATES } from "./STILL_RATES";
import { joinRates } from "./joinRates";

/** Where the four numbers of the root's attitude begin in an `IClipRow`, and where the coordinates do. */
const [TURN, VALUES]: readonly [number, number] = [3, 7];

/**
 * Prepare to bound how fast a rig moves between two samples, with the time between these as the unit.
 *
 * A coordinate is a cubic, and one that others lead follows its law. The turn of a joint is that of its axes one after
 * the other. Both parts of a swing are one rotation vector, so their lengths join before the turn is bounded.
 */
export function preparePlayedRates(
  rig: IAutoMovieResolvedRig,
  led: readonly ILedCoordinate[],
): (from: IClipRow, to: IClipRow, seconds: number) => IPlayedRates {
  const laws: ReadonlyMap<number, ILedCoordinate> = new Map(led.map((one) => [one.follower, one]));
  return (from, to, seconds) => {
    const count: number = from.numbers.length;
    const coefficients: Float64Array = new Float64Array(4 * count);
    let dot: number = 0;
    for (let i: number = TURN; i < VALUES; ++i) dot += from.numbers[i]! * to.numbers[i]!;
    for (let i: number = 0; i < count; ++i) {
      const side: number = i >= TURN && i < VALUES && dot < 0 ? -1 : 1;
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
        coefficients, 4 * i, 1,
        from.numbers[i]!, from.leaving[i]! * seconds, side * to.numbers[i]!, side * to.arriving[i]! * seconds,
      );
    }

    const known: Map<number, INumberRates> = new Map();
    const read = (coordinate: number): INumberRates => {
      const one: INumberRates | undefined = known.get(coordinate);
      if (one !== undefined) return one;
      const law: ILedCoordinate | undefined = laws.get(coordinate);
      const begin: number = from.numbers[VALUES + coordinate]!;
      let found: INumberRates;
      if (law === undefined) {
        const own: Float64Array = coefficients.subarray(4 * (VALUES + coordinate), 4 * (VALUES + coordinate) + 4);
        const { least, greatest } = AutoMovieGeometryCubicPieceOperations.cubicRange(own, 0, 0, 1);
        found = { begin, least, greatest, rates: curveVariation({ coefficients: own, seconds: 1 }) };
      } else {
        const hasCorner: boolean = law.leaders.some((leader) => read(leader).rates[2] === Infinity);
        const bounds: Float64Array = lawVariation(rig, law.coupling, coordinate, (leader) => {
          const leads: INumberRates = read(leader);
          return { ...leads, rates: Float64Array.of(leads.rates[0]!, leads.rates[1]!, hasCorner ? 0 : leads.rates[2]!, 0, 0) };
        }, 1)!;
        const way: number = bounds[1]!;
        found = {
          begin, least: begin - way, greatest: begin + way,
          rates: Float64Array.of(bounds[0]!, bounds[1]!, hasCorner ? Infinity : bounds[2]!, 0, 0),
        };
      }
      known.set(coordinate, found);
      return found;
    };

    const joints: Map<number, IFrameRates> = new Map();
    const joint = (link: number, includeOffset = true): IFrameRates => {
      const one: IFrameRates | undefined = includeOffset ? joints.get(link) : undefined;
      if (one !== undefined) return one;
      const { joint: number, first, count: freedoms } = rig.links[link]!;
      let seen: IFrameRates = {
        place: includeOffset
          ? Float64Array.of(AutoMovieGeometryVector3.length(rig.rig.joints![number]!.frame.position), 0, 0, 0, 0)
          : STILL_RATES.place,
        turn: STILL_RATES.turn,
      };
      let swing: Float64Array | null = null;
      for (let c: number = first; c < first + freedoms; ++c) {
        const { motion, unit } = rig.coordinates[c]!;
        const { rates } = read(c);
        if (unit !== "deg") {
          seen = joinRates(seen, { place: rates, turn: STILL_RATES.turn });
          continue;
        }
        if (motion === "swing-x") {
          swing = rates;
          continue;
        }
        const [rate, second]: readonly number[] = [1, 2].map((order) =>
          AutoMovieGeometryMath.radians(motion === "swing-y" && swing !== null ? AutoMovieGeometryMath.hypot(rates[order]!, swing[order]!) : rates[order]!));
        if (rate === 0 && second === 0) continue;
        seen = joinRates(seen, { place: STILL_RATES.place, turn: turnVariation(Float64Array.of(0, rate!, second!, 0, 0)) });
      }
      if (includeOffset) joints.set(link, seen);
      return seen;
    };

    const four: Float64Array = coefficients.subarray(4 * TURN, 4 * VALUES);
    return {
      coefficients,
      rootTurn: four.every((value, i) => i % 4 === 0 || value === 0)
        ? STILL_RATES.turn
        : attitudeVariation({ coefficients: four, seconds: 1 }),
      coordinate: (coordinate) => read(coordinate).rates,
      joint,
    };
  };
}
