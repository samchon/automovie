/**
 * What the weightlifting rules set alike for both bars, metres: the distance
 * `between` the inner collars, the width of a collar or `shoulder`, a `sleeve`'s
 * diameter and the largest `disc`'s.
 *
 * @reference International Weightlifting Federation, Technical and Competition
 *   Rules and Regulations 2020, "Men's bar", "Women's bar" and the table of discs,
 *   https://iwlf.in/wp-content/uploads/2021/03/IWF_TCRR_2020.pdf: a grip section of
 *   131 cm, sleeves of 5 cm, discs of 45 cm. The collar is what the bar's 220 cm
 *   leave beside that section and the sleeves' 41.5 cm, 3 cm on each side.
 */
export const BARBELL_RULE: Readonly<
  Record<"between" | "shoulder" | "sleeve" | "disc", number>
> = {
  between: 1.31,
  shoulder: 0.03,
  sleeve: 0.05,
  disc: 0.45,
};
