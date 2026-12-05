import type { IWindow as IGrappleSumoWindow } from "./IWindow";
import { SHIKIRI as GRAPPLE_SUMO_SHIKIRI } from "./SHIKIRI";
import { TACHIAI as GRAPPLE_SUMO_TACHIAI } from "./TACHIAI";
import { FINISH as GRAPPLE_SUMO_FINISH } from "./FINISH";

/**
 * The grip window: the hands leave the clay after the shikiri, meet the
 * partner at the tachiai and let go as the drive or throw ends.
 */
export function window(): IGrappleSumoWindow {
  return {
    reach: GRAPPLE_SUMO_SHIKIRI,
    take: GRAPPLE_SUMO_TACHIAI,
    release: GRAPPLE_SUMO_FINISH - 0.04,
    rest: 0.92,
  };
}
