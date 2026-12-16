import type { IAutoMovieHumanF1NativeLaw } from "@automovie/interface";

import { admitHumanChainTopology } from "../kinematics/chain-topology/admitHumanChainTopology";
import { AutoMovieHumanF1Placement } from "../native-body/f1/AutoMovieHumanF1Placement";
import { AutoMovieHumanF1Placing } from "../native-body/f1/AutoMovieHumanF1Placing";
import { AutoMovieHumanF1SegmentLengths } from "../native-body/f1/AutoMovieHumanF1SegmentLengths";
import type { IHumanNativeSkeletonRest } from "./IHumanNativeSkeletonRest";

/** One native bind shared by skeleton extraction and requested material points. */
export function prepareHumanNativeRest(
  fields: IAutoMovieHumanF1NativeLaw.IFields,
): IHumanNativeSkeletonRest & ReturnType<typeof AutoMovieHumanF1SegmentLengths.bind> {
  const bind: ReturnType<typeof AutoMovieHumanF1SegmentLengths.bind> =
    AutoMovieHumanF1SegmentLengths.bind(fields);
  return {
    ...bind,
    frames: AutoMovieHumanF1Placement.frames(
      undefined,
      admitHumanChainTopology(AutoMovieHumanF1Placing.CHAIN, bind.chain),
    ),
  };
}
