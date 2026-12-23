/** Skin of a trunk or a limb, in millimetres along the side and the front axes from the bone. */
export interface IHumanLimbSkin {
  /** Middle of the skin at a place in bones. Directions turn about it. */
  middle(place: number): readonly [side: number, front: number];
  /** From the middle to the skin in a direction in degrees. */
  radius(place: number, direction: number): number;
}
