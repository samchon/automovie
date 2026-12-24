import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { ILevelGroup } from "./ILevelGroup";
import type { ILevelPolynomials } from "./ILevelPolynomials";
import type { IMassPiece } from "./IMassPiece";
import { cutLevelCurve } from "./cutLevelCurve";
import { joinMassTurning } from "./joinMassTurning";
import { readPolynomial } from "./readPolynomial";

/**
 * Tell the angular momentum with which a flight begins.
 *
 * It is what the bodies had before, with what joins and what is pushed there. Over contacts
 * that is their inner momentum. The momentum that is stated for the flight itself already
 * contains what joins.
 *
 * @param last The piece before, or nothing at the begin of the movement.
 * @param turning Angular momentum at its end, where it was a flight too.
 * @param before Place and velocity of the mass before the change.
 * @param centre Its place after it.
 * @returns `null` where nothing tells it.
 */
export function enterMassFlight(
  group: ILevelGroup,
  last: Pick<IMassPiece, "phase" | "begin" | "length" | "bears"> | undefined,
  { phase, begin, length }: Pick<IMassPiece, "phase" | "begin" | "length">,
  turning: Vector | null,
  before: { readonly centre: Vector; readonly velocity: Vector },
  centre: Vector,
): Vector | null {
  const { phases, start, turn } = group;
  const { inner } = phases[phase]!.source;
  const earlier = last?.bears ? phases[last.phase]!.source.inner : null;
  const known: ILevelPolynomials | null = !last
    ? null
    : inner
      ? cutLevelCurve(inner, { begin, end: begin + length }, turn)
      : earlier
        ? cutLevelCurve(
            earlier,
            { begin: last.begin, end: last.begin + last.length },
            turn,
          )
        : null;
  const at: number = inner ? 0 : (last?.length ?? 0);
  const told: Vector | null = !last ? start.turning
    : !last.bears ? turning
    : known && { x: readPolynomial(known.x, at), y: readPolynomial(known.y, at), z: readPolynomial(known.z, at) };
  const contains: boolean = !!last && last.bears && !!inner;
  return told &&
    (contains ? told : joinMassTurning(group, phases[phase]!, told, before, centre));
}
