import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { IPlaceState } from "../least-work/IPlaceState";
import { lengthOf } from "../least-work/lengthOf";
import type { IRollLook } from "./IRollLook";
import type { IRollSection } from "./IRollSection";
import type { IRollingPair } from "./IRollingPair";
import { ROLL_COORDINATES } from "./ROLL_COORDINATES";
import { placeRound } from "./placeRound";
import { prepareRollSection } from "./prepareRollSection";
import { touchRound } from "./touchRound";

/**
 * Tell whether the slip of a movement at one second is what the round sides exclude of each other,
 * so that no finer walk takes it away.
 *
 * The movement already has its rolling. Asked again there, the law then wants almost no further
 * movement of the body. Where it wants one of at least half of the slip, the walk has missed it.
 * What follows the way of a lead turns by its past, which one second does not show, so there the
 * answer is no.
 */
export function isLeftByLaw(
  staging: IAutoMovieResolvedStaging,
  rolled: readonly IAutoMovieResolvedPieces[],
  section: IRollSection,
  pair: IRollingPair,
  second: number,
): boolean {
  const { coordinates } = staging.bodies[section.body]!.rig;
  const state: Float64Array = new Float64Array(ROLL_COORDINATES + coordinates.length);
  state[6] = 1;
  const look: IRollLook | string = prepareRollSection(staging, rolled, {
    ...section,
    runs: new Map(),
  })(second, "right", state);
  if (typeof look === "string" || look.headings.length > 0) return false;
  const seen: IPlaceState | string = placeRound(staging, rolled, pair, second, "right");
  if (typeof seen === "string") return false;
  const rates: Float64Array = look.move([]);
  const added: number = coordinates.reduce(
    (sum, { unit }, index) =>
      sum + Math.abs(rates[ROLL_COORDINATES + index]!) * (unit === "deg" ? AutoMovieGeometryMath.radians(look.reach) : 1),
    lengthOf(rates.subarray(0, 3)) + 2 * lengthOf(rates.subarray(3, ROLL_COORDINATES)) * look.reach,
  );
  return added < lengthOf(touchRound(pair, seen).passes) / 2;
}
