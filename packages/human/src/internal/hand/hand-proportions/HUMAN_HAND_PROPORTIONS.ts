import type { IHumanHandProportions } from "../IHumanHandProportions";

/**
 * The hand's lengths as shares of its measures.
 *
 * Source: `joints` are Buryanov and Kotiuk's Table III (X-rays of 66 adults), and `thumb` is Greiner's.
 *
 * Derived: `external` and `thumbProximal` follow from the lengths of Buryanov and Kotiuk's Table I, the
 * tip and the distal phalanx over their share in Table III.
 *
 * @reference A. Buryanov and V. Kotiuk, "Proportions of hand segments", Int. J. Morphol. 28(3), 2010.
 * @reference T. M. Greiner, "Hand anthropometry of U.S. Army personnel", NATICK/TR-92/011, 1991.
 */
export const HUMAN_HAND_PROPORTIONS: IHumanHandProportions = {
  joints: [
    [0.4123, 0.722],
    [0.4057, 0.7368],
    [0.3814, 0.7175],
    [0.3409, 0.6608],
  ],
  external: [0.872, 1, 0.927, 0.716],
  thumbProximal: 0.536,
  thumb: [0.351, 0.359],
};
