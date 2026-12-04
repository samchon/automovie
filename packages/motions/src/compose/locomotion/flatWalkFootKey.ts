import type { IHumanWalkFootKey } from "../../internal/walk-foot-contacts/IHumanWalkFootKey";
import type { IHumanWalkPrint } from "./IHumanWalkPrint";
import { levelWalkFootPitch as levelPitch } from "../../internal/walk-foot-contacts/levelWalkFootPitch";

/*
 * The foot flat on its print, at rest.
 */
export function flatWalkFootKey(print: IHumanWalkPrint, time: number): IHumanWalkFootKey {
  return {
    type: "stop",
    time,
    ankle: print.ankle,
    rotation: print.rotation ?? levelPitch(print.yaw, 0),
    toes: 0,
  };
}
