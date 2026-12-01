/** How far an action carries its actor along the ground and through space. */
export interface IActionDisplacement {
  groundDistance: number;
  travelDistance: number;
  alreadyThere: boolean;
  verticalOnly: boolean;
}
