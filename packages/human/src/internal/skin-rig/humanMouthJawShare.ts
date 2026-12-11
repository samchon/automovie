import type { IHumanMouthJawShareLaw } from "../head/mouth-prior/IHumanMouthJawShareLaw";
import { smoothstep5 } from "./smoothstep5";

/**
 * The jaw's share of the face's skin at a place about the mouth
 * (`IHumanMouthJawShareLaw`).
 *
 * The slit's elliptic angle comes from the place's distances to the two
 * commissures, `cos(nu) = (r2 - r1) / 2` in half widths.
 *
 * @param law The law.
 * @param place The place, in shares of the mouth's half width across and of
 *   the stomion-to-menton height otherwise.
 * @param aspect The stomion-to-menton height over the half width.
 * @param side The side of the slit the place lies on, +1 above and -1 below.
 * @returns The share, 0 to 1.
 */
export function humanMouthJawShare(
  law: IHumanMouthJawShareLaw,
  place: {
    /** Across from the midline. */
    u: number;
    /** Up from the contact line. */
    v: number;
    /** Down from the floor under the jaw, the chord from the menton to the cervical point. */
    below: number;
    /** Forward of the cervical point. */
    ahead: number;
  },
  aspect: number,
  side: 1 | -1,
): number {
  const { u, v } = place;
  const e: number = Math.max(
    0,
    place.below - (law.border + law.lift * place.ahead - law.rise * u * u),
  );
  const neck: number = Math.exp(-e / law.neck);
  const below: number =
    law.lower *
    Math.exp(-((u / law.reach) ** 2)) *
    (1 - (1 - neck) * smoothstep5(e / law.turn));
  const above: number = law.upper * Math.exp(-Math.max(0, v) / law.cheek);
  const b: number = v * aspect;
  const cos: number = Math.max(
    -1,
    Math.min(1, (Math.hypot(u + 1, b) - Math.hypot(u - 1, b)) / 2),
  );
  const slit: number = 0.5 * (1 - side * Math.sqrt(1 - cos * cos));
  return above + (below - above) * slit;
}
