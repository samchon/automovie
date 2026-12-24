import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { ILevelGroup } from "./ILevelGroup";
import type { ILevelPhase } from "./ILevelPhase";
import type { ILevelPolynomials } from "./ILevelPolynomials";
import type { IMassPiece } from "./IMassPiece";
import type { IMassSpan } from "./IMassSpan";
import { MASS_MOVEMENT } from "./MASS_MOVEMENT";
import { controlPolynomial } from "./controlPolynomial";
import { cutLevelCurve } from "./cutLevelCurve";
import { derivePolynomial } from "./derivePolynomial";
import { readPolynomial } from "./readPolynomial";
import { refuseMass } from "./refuseMass";
import { shiftPolynomial } from "./shiftPolynomial";
import { stateMassPiece } from "./stateMassPiece";

/** Rounding of a number of parts. */
const ROUNDING: number = 1e-9;

/**
 * Cut the spans with contacts into pieces over which the press point moves straight.
 *
 * A piece is no longer than half the time constant of the mass, and each phase has two at
 * least. Trials with a third of that length changed the path by 3 mm. Contacts that move
 * against each other leave the straight line of their corners by `h^2 / 8` times their
 * acceleration, so pieces are short enough to keep that below the tolerance.
 */
export function splitMassSpans(
  group: ILevelGroup,
  spans: readonly IMassSpan[],
  tolerance: number,
): IAutoMovieStagingResult<readonly IMassSpan[]> {
  const pieces: IMassSpan[] = [];
  for (const span of spans) {
    const { source: { phase, interval }, contacts }: ILevelPhase = group.phases[span.phase]!;
    if (!contacts.length) {
      pieces.push(span);
      continue;
    }
    const { length, carry, arm, mass, drift }: IMassPiece = stateMassPiece(group, span);
    const levers: readonly number[] = controlPolynomial(arm, length, arm.length - 1).map((one) => one / mass);
    if (!levers.every((one) => one > tolerance) && !levers.every((one) => one < -tolerance))
      return refuseMass(MASS_MOVEMENT, "unsupported", Math.min(...levers.map(Math.abs)), "A centre of mass above its contacts, or below the point from which it hangs", `In phase ${phase} the centre of mass comes to the height of its contacts, where no place of the load decides its movement. Such a phase is not implemented yet.`, "Keep the centre above the contacts, or wait for a version that has it.");
    const pull: number = Math.max(...[0, length / 2, length].map((at) => Math.abs(readPolynomial(carry, at) / readPolynomial(arm, at))));
    const bend: number = Math.max(0, ...contacts.flatMap(({ moves }) => {
      const own: ILevelPolynomials = moves ? cutLevelCurve(moves, span, group.turn) : { x: [0], y: [0], z: [0] };
      const [x, z] = (["x", "z"] as const).map((axis) => [own[axis], drift[axis]].map((curve) => derivePolynomial(derivePolynomial(curve))));
      return [0, length].map((at) => Math.hypot(...[x!, z!].map(([one, mean]) => readPolynomial(one!, at) - readPolynomial(mean!, at))));
    }));
    const least: number = Math.max(2 * Math.sqrt(pull), 2 / (interval.end - interval.start), Math.sqrt(bend / (8 * tolerance)));
    const count: number = Math.max(1, Math.ceil(least * length - ROUNDING));
    for (let part: number = 0; part < count; ++part) {
      const [from, to]: readonly [number, number] = [(part * length) / count, ((part + 1) * length) / count];
      pieces.push({
        phase: span.phase, begin: span.begin + from, end: part === count - 1 ? span.end : span.begin + to,
        height: shiftPolynomial(span.height, from),
      });
    }
  }
  return { success: true, value: pieces };
}
