/** How far the end of a wall runs on along it, by the place on its cross-section. A square end has zeros. */
export interface IWallEnd {
  /** Metres along the wall for each metre up its face. */
  readonly y: number;
  /** Metres along the wall for each metre from its middle toward `+Z`. */
  readonly z: number;
}
