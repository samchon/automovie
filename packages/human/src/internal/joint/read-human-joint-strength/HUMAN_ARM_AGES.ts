/**
 * Youngest and oldest person, in years, on whom the torques of the arm were measured. Their
 * line over the age goes on beyond both, where nobody measured it.
 *
 * @reference [Harbo, Brincks and Andersen 2012](https://link.springer.com/article/10.1007/s00421-011-1975-3): 178 volunteers aged 15 to 83 years
 */
export const HUMAN_ARM_AGES: { readonly from: number; readonly to: number } = {
  from: 15,
  to: 83,
};
