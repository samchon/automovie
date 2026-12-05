/**
 * An in-hand move: a shift to a site's grip or a roll across the fingers.
 */
export interface IHumanRegripInHand {
  type: "shift" | "roll";
  site: string;
}
