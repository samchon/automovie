import type { IAutoMovieMotionHumanScene } from "@automovie/interface";

import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { template as riseTemplate } from "../../floor-support/recovery/rise/template";
import { sledRide as sceneWinterSledRide } from "./sledRide";

/**
 * A sled run: sit on the stationary sled, ride its authored descent to the
 * stop within the sit's hold, and stand up off it onto the ground.
 * Parameter chain: The rider's chain, standing at the sled.
 * Parameter run: The ride and the side to stand up to.
 * Returns: The chain ending standing beside the sled.
 */
export function sledRun<Chain extends AutoMovieMotionHumanChainCore>(
  chain: Chain,
  run: IAutoMovieMotionHumanScene.ISledRun,
): Chain {
  return chain
    .play({
      name: "sledRide",
      template: sceneWinterSledRide,
      params: run.ride,
      anchor: `${run.id}/ride`,
    })
    .play({
      name: "rise",
      template: riseTemplate,
      params: run.exit === undefined ? {} : { to: run.exit },
      anchor: `${run.id}/off`,
    });
}
