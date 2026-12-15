import type {
  AutoMovieQuaternionTuple,
  IAutoMovieHumanNeutralBody,
} from "@automovie/interface";

import { humanNeutralAnkleDerive } from "../../internal/rest-pose/neutral-ankle/humanNeutralAnkleDerive";

/**
 * The ankle's neutral: the foot keeps the floor and points straight ahead.
 *
 * Neutral-0 stands with the feet parallel, each foot's long axis in a sagittal
 * plane (DGUV F 4030, `docs/sources/dguv-f4030-neutral-zero.md`), so the foot's
 * turn from the bind is the turn about the vertical that brings its heading
 * (the ankle-to-toes line seen from above) onto the forward axis. The turn is
 * about the vertical only, so the sole keeps its own tilt and the straightened
 * legs' change of ankle height is put back on the floor by the composition. The
 * toes ride the foot, which puts the metatarsophalangeal joints at zero.
 */
export namespace AutoMovieHumanNeutralAnkle {
  /**
   * The foot's world turn from the bind.
   *
   * @param body The bind skeleton.
   * @param side Which foot.
   * @returns The turn about the vertical from the bind heading to straight
   *   ahead.
   */
  export function derive(
    body: IAutoMovieHumanNeutralBody,
    side: "left" | "right",
  ): AutoMovieQuaternionTuple {
    return humanNeutralAnkleDerive(body, side);
  }
}
