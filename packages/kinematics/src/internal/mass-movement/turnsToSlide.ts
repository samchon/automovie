import {
  AutoMovieGeometryMath,
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { ILevelPhase } from "./ILevelPhase";

/** Share of a second below which two seconds are one. */
const ROUNDING: number = AutoMovieGeometryMath.pow(2, -40);

/**
 * Whether a contact that bears on begins or ends to slide at a second, or turns its slip round.
 *
 * Friction then jumps from what motion gives to what rest needs, and the acceleration of the
 * mass with it.
 *
 * @param before The phase before that second.
 * @param after The one behind it, or the same one again inside a phase.
 */
export function turnsToSlide(
  before: Pick<ILevelPhase, "contacts">,
  after: Pick<ILevelPhase, "contacts">,
  second: number,
): boolean {
  const near: number = ROUNDING * Math.max(1, Math.abs(second));
  const direct = (
    { against }: AutoMovieKinematicsMassMovement.ISlide,
    side: AutoMovieCompilerSide,
  ): Vector => {
    const read: Float64Array = new Float64Array(3);
    Cubic.readStagedCurve(against, second, side, read);
    return { x: read[0]!, y: read[1]!, z: read[2]! };
  };
  return before.contacts.some(({ relation, slid }) => {
    const next = after.contacts.find((one) => one.relation === relation);
    if (!next) return false;
    const last = slid.find(
      ({ interval }) => Math.abs(interval.end - second) <= near,
    );
    const first = next.slid.find(
      ({ interval }) => Math.abs(interval.start - second) <= near,
    );
    return last && first
      ? V.dot(direct(last, "left"), direct(first, "right")) < 0
      : !!last || !!first;
  });
}
