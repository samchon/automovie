import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { AutoMovieHumanF1Placing } from "../../generation/AutoMovieHumanF1Placing";

export namespace AutoMovieHumanF1SegmentLengthsData {
  /*
   * The fingers and their segment prefixes; the thumb's bones are its metacarpal's, proximal's and distal's.
   */
  export const FINGERS: readonly string[] = [
    "index",
    "middle",
    "ring",
    "pinky",
    "thumb",
  ];

  export function joint(name: string): IAutoMovieHumanSegmentJoint {
    const found: IAutoMovieHumanSegmentJoint | undefined = AutoMovieHumanF1Placing.CHAIN.find(
      (j: IAutoMovieHumanSegmentJoint): boolean => j.name === name,
    );
    if (found === undefined) throw new Error("f1's chain has no joint " + name);
    return found;
  }

  export function norm(v: AutoMovieVector3Tuple): number {
    return Math.hypot(v[0], v[1], v[2]);
  }
}
