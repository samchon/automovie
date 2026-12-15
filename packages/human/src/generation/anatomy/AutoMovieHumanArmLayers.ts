import type {
  IAutoMovieHumanArmLaw,
  IAutoMovieLoftChain,
} from "@automovie/interface";

import { humanArmLayersOf } from "../../internal/arm/arm-layers/humanArmLayersOf";

/**
 * The arm's chain `arm.<side>` from its law: one layer per parameter of the
 * law, each the ring its plane cuts at the chain's uniform phases, in a frame
 * whose in-plane axis is carried down from the level shoulder ring by the
 * least rotation between neighbouring planes (`AutoMovieHumanLimbFrame.carry`),
 * so the frames turn only as the bones bend. Station slopes are the planes'
 * own, read a twentieth of a millimetre either side. The right side is the
 * left's mirror, its phase reversed.
 */
export namespace AutoMovieHumanArmLayers {
  /**
   * The chain of a side.
   *
   * @param law The arm's sections in the left frame.
   * @param side Side.
   * @param sign 1 for the left, -1 for the right.
   * @returns The chain.
   */
  export function of(
    law: IAutoMovieHumanArmLaw,
    side: "left" | "right",
    sign: 1 | -1,
  ): IAutoMovieLoftChain {
    return humanArmLayersOf(law, side, sign);
  }
}
