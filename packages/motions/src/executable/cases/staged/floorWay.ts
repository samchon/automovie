import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { floorWays } from "../../../internal/whole-body/floorWays";

/** Ways of the person `a` down to the ground and postures on it, for the positions of `setCase`. */
export const floorWay = floorWays({ body: "a", stood: STAGE_START, act: "set", ground: onPart("ground", "top") });
export namespace floorWay {
  export type IWay = floorWays.IWay;
  export type IPlank = floorWays.IPlank;
}
