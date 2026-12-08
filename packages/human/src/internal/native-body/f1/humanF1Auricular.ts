import type {
  IAutoMovieConstructionPortLoop,
  IAutoMovieHumanF1,
} from "@automovie/interface";

import { HUMAN_F1_ROOT_CONTROLS } from "../../root-attachment/f1-root-controls/HUMAN_F1_ROOT_CONTROLS";

/**
 * The ear's two ports at a pose: the stored loops at the stations the trunk
 * carries them to.
 */
export function humanF1Auricular(
  placed: IAutoMovieHumanF1.IAssembly,
): IAutoMovieHumanF1.IRootControls["ear"] {
  function at(
    loop: IAutoMovieConstructionPortLoop,
  ): IAutoMovieConstructionPortLoop {
    const station: number = placed.station(
      placed.body.trunk.name,
      1000 * loop.centre.station,
    );
    return { ...loop, centre: { ...loop.centre, station: station / 1000 } };
  }
  const [left, right]: IAutoMovieHumanF1.IRootControls["ear"] =
    HUMAN_F1_ROOT_CONTROLS.ear;
  return [at(left), at(right)];
}
