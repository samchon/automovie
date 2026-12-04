import type { IAutoMovieHumanSegmentJoint } from "@automovie/interface";
import { AutoMovieHumanF1Placement } from "../../../generation/AutoMovieHumanF1Placement";
import { AutoMovieHumanF1Placing } from "../../../generation/AutoMovieHumanF1Placing";

export function stand(
  chain: readonly IAutoMovieHumanSegmentJoint[],
): readonly IAutoMovieHumanSegmentJoint[] {
  if (chain === AutoMovieHumanF1Placing.CHAIN) return chain;
  const drop: number =
    ANKLE -
    AutoMovieHumanF1Placement.frame("foot", AutoMovieHumanF1Placement.frames(undefined, chain)).origin[1]!;
  if (drop === 0) return chain;
  return chain.map(
    (joint: IAutoMovieHumanSegmentJoint): IAutoMovieHumanSegmentJoint =>
      joint.parent === null
        ? {
            ...joint,
            offset: [
              joint.offset[0],
              joint.offset[1] + drop,
              joint.offset[2],
            ],
          }
        : joint,
  );
}

/*
 * f1's ankle centre's height over the floor, mm: the foot's origin in the reference.
 */
const ANKLE: number = AutoMovieHumanF1Placement.frame("foot").origin[1]!;
