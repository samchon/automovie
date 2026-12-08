/**
 * One cross section of the elastomer opening or the drum, in metres.
 */
export interface IWasherDrumSection {
  /**
   * Vertical center of the section.
   */
  centre: number;
  /**
   * Outside width and height of the appliance.
   */
  width: number;
  height: number;
  /**
   * Circumradius and side count of the unobstructed polygon.
   */
  radius: number;
  sides: number;
  /**
   * Back and front planes of this section.
   */
  back: number;
  front: number;
  /**
   * Color of the solid material around the opening.
   */
  color: string;
}
