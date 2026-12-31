/**
 * One series' row of the sheet on one wheel size: the figures every seat
 * width shares, millimetres and degrees, and by seat width its overall width
 * and total mass; a 14-inch Ergo row is printed for 6-inch and 7-inch
 * casters, its front-edge height, overall height and masses paired 6-inch
 * first.
 */
export interface IWheelchairSheetRow {
  /**
   * The series' name, the start of each model's name.
   */
  series: string;

  /**
   * The caster's size, inches.
   */
  caster: number;

  /**
   * The seat's depth, millimetres.
   */
  depth: number;

  /**
   * The seat's front edge above the floor, millimetres.
   */
  edge: number;

  /**
   * The back's height, millimetres.
   */
  back: number;

  /**
   * The back's angle, degrees.
   */
  angle: number;

  /**
   * The armrest's height, millimetres.
   */
  arm: number;

  /**
   * The footrest to seat distance, its least and greatest, millimetres.
   */
  foot: readonly [number, number];

  /**
   * The overall length with the legrest, its least and greatest, millimetres;
   * equal ends where the row gives one length.
   */
  length: readonly [number, number];

  /**
   * The overall height, millimetres.
   */
  height: number;

  /**
   * By seat width, millimetres: the seat width, the overall width and the
   * total mass in kilograms.
   */
  widths: readonly (readonly [number, number, number])[];
}
