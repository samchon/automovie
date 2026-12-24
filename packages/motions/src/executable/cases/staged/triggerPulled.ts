import type { AutoMovieHumanSide, IAutoMovieStagingNumber } from "@automovie/interface";

import { facing } from "../../../internal/statement/facing";
import { onPart } from "../../../internal/statement/onPart";
import type { AutoMovieMotionShooting } from "../../../templates/archery/AutoMovieMotionShooting";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { fingerBends } from "./fingerBends";
import { propAct } from "./propAct";

/** The pad of an index finger comes to the trigger of a held weapon, draws it until the shot breaks and lets it go forward. */
export function triggerPulled({ thing, travel, person = "a", side = "right", meets = 0.1 }: triggerPulled.ITrigger): AutoMovieMotionShooting.IShoot.ITrigger {
  return {
    by: { a: onPart(thing, "trigger#contact"), b: facing(onPart(person, `${side}IndexPad`)), hold: propAct.nearly(45) },
    meets, coordinate: { body: thing, of: "trigger" }, pulled: travel, released: 0, releases: 0.15, pace: { type: "eased" },
  };
}
export namespace triggerPulled {
  /** Which trigger, and whose finger. */
  export interface ITrigger {
    /** The weapon, whose joint `trigger` is drawn. */
    readonly thing: string;

    /** Metres by which the trigger moves, as the declaration of the weapon states them. */
    readonly travel: IAutoMovieStagingNumber;

    /** The person `a` when absent. */
    readonly person?: string;

    /** The right hand when absent. */
    readonly side?: AutoMovieHumanSide;

    /** Seconds until the finger is there. A tenth of a second when absent. */
    readonly meets?: number;
  }

  /** The hand round the grip. Its index is left to the trigger. */
  export const HAND: fingerBends.IFingers = { Thumb: FINGERS.gripped.Thumb, Middle: FINGERS.gripped.Middle, Ring: FINGERS.gripped.Ring, Little: FINGERS.gripped.Little };
}
