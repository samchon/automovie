/**
 * What the weightlifting rules set alike for both bars, metres: the distance
 * `between` the inner collars, the width of a collar or `shoulder` and a `sleeve`'s
 * diameter.
 *
 * @reference International Weightlifting Federation, Technical and Competition
 *   Rules and Regulations 2020, "Men's bar" and "Women's bar",
 *   https://iwlf.in/wp-content/uploads/2021/03/IWF_TCRR_2020.pdf: a grip section of
 *   131 cm, sleeves of 5 cm. The collar is what the bar's 220 cm
 *   leave beside that section and the sleeves' 41.5 cm, 3 cm on each side.
 */
export const BARBELL_RULE: Readonly<
  Record<"between" | "shoulder" | "sleeve", number>
> = {
  between: 1.31,
  shoulder: 0.03,
  sleeve: 0.05,
};
