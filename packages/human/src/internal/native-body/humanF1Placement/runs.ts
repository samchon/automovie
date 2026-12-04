import type { IAutoMovieHumanF1Placing, IAutoMovieHumanSegmentJoint } from "@automovie/interface";
import { AutoMovieHumanF1Placing } from "../../../generation/AutoMovieHumanF1Placing";

export function runs(family: string): string[] {
  const names: string[] | undefined = AutoMovieHumanF1Placing.PATHS[family];
  if (names === undefined) throw new Error("f1 has no path for " + family);
  return names.slice(1).map((name: string): string => {
    const far: IAutoMovieHumanF1Placing.IPlaced = AutoMovieHumanF1Placing.POINTS[name]!;
    const parent: string | null =
      AutoMovieHumanF1Placing.CHAIN.find((joint: IAutoMovieHumanSegmentJoint): boolean => joint.name === far.frame)
        ?.parent ?? null;
    return far.local.every((x: number): boolean => x === 0) && parent !== null
      ? parent
      : far.frame;
  });
}
