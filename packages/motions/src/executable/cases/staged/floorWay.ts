import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { floorWays } from "../../../internal/whole-body/floorWays";
import { GROUND_TOP } from "./GROUND_TOP";

/** Ways of the person `a` down to the ground and postures on it, for the positions of `setCase`. */
export const floorWay = floorWays({ body: "a", stood: STAGE_START, act: "set", ground: GROUND_TOP, first: "right", form: floorWays.FORM });
export namespace floorWay {
  export type IWay = floorWays.IWay;
  export type IPlank = floorWays.IPlank;
}
