/**
 * Sex-matched skull and limb means of separately sampled adults age5+.
 */
export interface ISkeleton {
  /*
   * Humerus, radius and metacarpus maximum lengths, metres.
   */
  fore: readonly [number, number, number];
  /*
   * Femur, tibia and metatarsus maximum lengths, metres.
   */
  hind: readonly [number, number, number];
  /*
   * Greatest cranium length, metres.
   */
  head: number;
  /*
   * Greatest breadth across parietal processes, metres.
   */
  headWidth: number;
}
