import type {
  IAutoMovieSampleSurfaceNetwork,
  IAutoMovieSurfaceCage,
} from "@automovie/interface";

import { rigSurfaceNetwork } from "./rigSurfaceNetwork";

/** Sample a surface network's rest control cage at one tier. */
export function sampleSurfaceNetwork(
  props: IAutoMovieSampleSurfaceNetwork.IProps,
): IAutoMovieSurfaceCage {
  return rigSurfaceNetwork(props).cage;
}
