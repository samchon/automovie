import type { IAutoMovieMotionHumanScene } from "@automovie/interface";

import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { humanSurfaceSupportStep } from "../../ground-contact/surface-motion/humanSurfaceSupportStep";
import { snowboardRide as sceneWinterSnowboardRide } from "./snowboardRide";
import { supportStep } from "./supportStep";

/*
 * Winter recreation on one shared piece of equipment. A snowboard binds both
 * feet to one board pose, so its turn is read from that board's two edges
 * (binding reaction forces on one board, J-STAGE sposun 26:233; turn pressure
 * on the board, SCITEPRESS 79522), apart from bilateral ski support. A runner
 * sled carries a seated rider on its deck, with the rider's hands optionally on
 * its side rails (Paricon's seated steel-runner sled). The production authors
 * each prop's trajectory; these laws admit the contacts and carry the rider.
 */

/**
 * A snowboard run: step onto the staged board, ride it with the chosen
 * edge change, and either step off after the stop or stay bound for a
 * continuing run.
 * Parameter chain: The rider's chain, standing beside the board.
 * Parameter run: The mount point, the ride and the optional dismount.
 * Returns: The chain ending bound on the board or standing beside it.
 */
export function snowboardRun<Chain extends AutoMovieMotionHumanChainCore>(
  chain: Chain,
  run: IAutoMovieMotionHumanScene.ISnowboardRun,
): Chain {
  const ridden: Chain = chain
    .play({
      name: humanSurfaceSupportStep.name,
      template: supportStep,
      params: { to: run.mount, onto: run.ride.on },
      anchor: `${run.id}/bind`,
    })
    .play({
      name: "snowboardRide",
      template: sceneWinterSnowboardRide,
      params: run.ride,
      anchor: `${run.id}/ride`,
    });
  return run.dismount === undefined
    ? ridden
    : ridden.play({
        name: humanSurfaceSupportStep.name,
        template: supportStep,
        params: { to: run.dismount, from: run.ride.on },
        anchor: `${run.id}/off`,
      });
}
