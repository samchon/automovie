import type { AutoMovieArchetypeVolleyballNet } from "../../models/sport/court/AutoMovieArchetypeVolleyballNet";

/**
 * The top of the net in each class.
 *
 * @reference [FIVB Official Volleyball Rules 2025-2028](https://www.fivb.com/wp-content/uploads/2025/01/FIVB-Volleyball_Rules2025_2028-EN-v05.pdf):
 *   rule 2.1.1, net height 2.43 m for men and 2.24 m for women.
 */
export const VOLLEYBALL_NET_CLASSES: Readonly<
  Record<AutoMovieArchetypeVolleyballNet.Net, Readonly<{ height: number }>>
> = {
  men: { height: 2.43 },
  women: { height: 2.24 },
};
