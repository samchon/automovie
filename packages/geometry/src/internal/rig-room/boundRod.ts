import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigRange,
} from "@automovie/interface";

import { asinBinary64 } from "../binary64/binary64Operations";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import { RAD2DEG } from "../rotation/quaternion/RAD2DEG";
import type { IRigFollowBounds } from "./IRigFollowBounds";
import { followRod } from "./followRod";

/**
 * Bound the place of a slide while its crank turns through an interval.
 *
 * Between two dead centres the slide goes one way, so its extremes lie at the ends of the
 * interval and at the dead centres in it. The offset moves the inner one away from half a turn
 * behind the outer one, to `sin t = -offset / (rod - crank)`.
 */
export function boundRod(
  coupling: IAutoMovieResolvedRig.IRod,
  { least, most }: IAutoMovieRigRange,
): IRigFollowBounds {
  const { leader, crank, rod, offset, dead } = coupling;
  const at = (value: number): number => followRod(coupling, value).value;
  const inner: number = dead +
    (Math.PI + asinBinary64(offset / (rod - crank)) -
      asinBinary64(offset / (rod + crank))) * RAD2DEG;
  /** The rod leans by no more than this sine, which bounds how fast the slide goes for the crank. */
  const lean: number = (crank + Math.abs(offset)) / rod;
  const steepest: number = least === most
    ? 0
    : (crank / Math.sqrt((1 - lean) * (1 + lean))) * DEG2RAD;
  if (!(most - least < TURN)) {
    const [far, near]: readonly [number, number] = [at(dead), at(inner)];
    // Each turn that was begun counts whole.
    return {
      least: near,
      most: far,
      leaders: [
        {
          leader,
          way: 2 * (far - near) * Math.ceil((most - least) / TURN),
          steepest,
        },
      ],
    };
  }
  const passed: readonly number[] = [
    least,
    ...[dead, inner].map((centre) => centre + TURN * Math.ceil((least - centre) / TURN)).filter((
      centre,
    ) => centre > least && centre < most).sort((
      one,
      other,
    ) => one - other),
    most,
  ].map(at);
  return {
    least: Math.min(...passed),
    most: Math.max(...passed),
    leaders: [
      {
        leader,
        way: passed.reduce(
          (sum, value, index) => (index === 0
            ? sum
            : sum + Math.abs(value - passed[index - 1]!)),
          0,
        ),
        steepest,
      },
    ],
  };
}

/** A whole turn of a crank, degrees. */
const TURN: number = 360;
