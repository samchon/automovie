/**
 * The jaw's share of the face's skin around the mouth, as a function of the
 * place `u` across, the half width's share (midline 0, cheilion 1), the place
 * `v` up from the contact line, the place `d` down from the floor under the
 * jaw, the chord from the menton to the cervical point, and the place `a`
 * forward of the cervical point, the last three in shares of the
 * stomion-to-menton height.
 *
 * Below the line the share is `B = lower exp(-(u / reach)^2) K`. `K` holds 1
 * down to the mandible's border, `border + lift a - rise u^2` under the floor,
 * then falls past it by `e` as `1 - (1 - exp(-e / neck)) smoothstep(e /
 * turn)`: a decay down the neck, eased in across the border's turn. The
 * border follows the floor, not a height: the floor lies near the menton's
 * height from the chin to the throat, so a border by height alone cuts across
 * it. Above the line the share is `A = upper exp(-v / cheek)`.
 *
 * The two meet through the slit between the lips: `A + (B - A) S`, where `S =
 * (1 - sigma sin(nu)) / 2` and `nu` is the place's elliptic angle about the
 * slit from cheilion to cheilion, both axes in half widths, and `sigma` is the
 * side of the slit the place lies on, +1 above. Across the slit the share
 * jumps by `(B - A) sqrt(1 - u^2)`, closing at the commissures as a cut's
 * harmonic field does at its tips; beyond them (`sin(nu) = 0` on the line)
 * the skin is continuous.
 */
export interface IHumanMouthJawShareLaw {
  /** The lower lip's share at the midline on the line. */
  readonly lower: number;

  /** Lateral reach below the line. */
  readonly reach: number;

  /** The mandible's border's depth under the floor at the cervical point, at the midline; negative above it. */
  readonly border: number;

  /** The border's fall under the floor per height forward of the cervical point. */
  readonly lift: number;

  /** Rise of the border per `u^2`. */
  readonly rise: number;

  /** Depth of the border's turn. */
  readonly turn: number;

  /** Decay length down the neck. */
  readonly neck: number;

  /** The upper lip's share on the line. */
  readonly upper: number;

  /** Decay length up the cheek. */
  readonly cheek: number;
}
