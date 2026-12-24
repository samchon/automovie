import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagingAnswer,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { ILevelGroup } from "./ILevelGroup";
import type { IMassLevel } from "./IMassLevel";
import type { IMassTrace } from "./IMassTrace";
import { cutLevelCurve } from "./cutLevelCurve";
import { derivePolynomial } from "./derivePolynomial";
import { readPolynomial } from "./readPolynomial";
import { traceMassPiece } from "./traceMassPiece";
import { turnMassForces } from "./turnMassForces";

/**
 * List what the movement leaves out of the balance.
 *
 * A phase with contacts and an unknown inner momentum counts it as 0. A moment about the
 * upright line is not among the conditions of a load that presses, so where forces from
 * outside or the parts of the bodies ask for one, only its size is known and not whether
 * the contacts can give it.
 *
 * @param length Size of the movement, metres.
 */
export function listMassUntested(
  group: ILevelGroup,
  level: IMassLevel,
  length: number,
): IAutoMovieStagingAnswer[] {
  const { phases, turn, gravity } = group;
  const answers: IAutoMovieStagingAnswer[] = [];
  const add = (
    interval: IAutoMovieMotionInterval,
    part: string,
    missing: string,
  ): void => {
    answers.push({
      interval,
      part,
      outcome: { type: "untested", missing },
      worst: null,
    });
  };
  for (const [index, { source, contacts }] of phases.entries()) {
    if (!contacts.length) continue;
    const { inner, interval, applied, phase, mass } = source;
    if (!inner)
      add(interval, "inner", `The angular momentum of the parts against each other in phase ${phase}. It counts as 0.`);
    if (!inner && !applied.length) continue;
    let most: number = 0;
    for (const [number, piece] of level.pieces.entries()) {
      if (piece.phase !== index) continue;
      const trace: (at: number) => IMassTrace = traceMassPiece(
        level,
        number,
        level.states[number]!,
      );
      for (const at of [0, piece.length]) {
        const { place, force, point }: IMassTrace = trace(at);
        const outer: Vector = turnMassForces(group, piece, at, place);
        const change: number = inner
          ? readPolynomial(
              derivePolynomial(
                cutLevelCurve(inner, { begin: piece.begin, end: piece.begin + piece.length }, turn).y,
              ),
              at,
            )
          : 0;
        most =
          Math.max(most, Math.abs(change - outer.y - V.cross(V.subtract(point, place), force).y));
      }
    }
    if (most > PRECISION * mass * gravity * length)
      add(interval, "twist", `Whether the contacts of phase ${phase} can give a moment of up to ${most} N m about the upright line.`);
  }
  return answers;
}

/** Precision of a moment that comes from a solved movement, as a part of the weight times the size. */
const PRECISION: number = 1e-7;
