import type { IAutoMovieHumanSegmentJoint } from "@automovie/interface";
import { AutoMovieHumanF1Placing } from "../../../generation/AutoMovieHumanF1Placing";

export function readHumanF1SegmentJoint(name: string): IAutoMovieHumanSegmentJoint {
  const found: IAutoMovieHumanSegmentJoint | undefined = AutoMovieHumanF1Placing.CHAIN.find(
    (j: IAutoMovieHumanSegmentJoint): boolean => j.name === name,
  );
  if (found === undefined) throw new Error("f1's chain has no joint " + name);
  return found;
}
