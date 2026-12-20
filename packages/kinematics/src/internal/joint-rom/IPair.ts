import type { IClamp } from "./IClamp";
import type { IValues } from "./IValues";

/*
 * One bone's two clamp forms.
 */
export interface IPair {
  /*
   * The record clamp.
   */
  joint: IClamp;

  /*
   * The angle-taking form.
   */
  values: IValues;
}
