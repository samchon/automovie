/**
 * The bars of the machine at scale 1, metres.
 *
 * `ahead` and `height` place the pivot of the boom before the axis of the swing
 * and above the ground.
 *
 * @reference arXiv 2609.16696, equations 1 to 4: all but `height`, which it does
 *   not give and which is test data.
 */
export const EXCAVATOR_LENGTHS = { ahead: 0.12, height: 1.9, boom: 6.245, stick: 3.113, bucket: 1.91 } as const;
