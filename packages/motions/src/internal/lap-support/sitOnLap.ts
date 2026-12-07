import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanSitOnLap,
} from "@automovie/interface";

import { interrupts as sitInterrupts } from "../seated-placement/sit/interrupts";
import { planSitOnLap } from "./planSitOnLap";

/**
 * Sit on a seated partner's lap. The lap is the seated partner's thighs where
 * they are at the start: its height is the top of the two thighs' middles
 * (`thighFrontLeft` and `thighFrontRight`), its heading the partner's hips to
 * knees. The sit law (`sit`) sits the body onto it as onto a seat facing that
 * heading, the seat's front edge set so the sitter's seat socket comes to rest
 * over the thighs' middles; a lap above the sitter's band is got onto as a high
 * seat, the feet hanging. The sit's seat window bears instead on the partner:
 * half on each thigh. A partner whose thighs are not near level is refused as
 * not seated.
 */
export const sitOnLap: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanSitOnLap> =
  {
    name: "sitOnLap",
    interrupts: sitInterrupts,
    plan: planSitOnLap,
  };
