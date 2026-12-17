import type { IAutoMovieHumanSegmentJoint } from "@automovie/interface";

/** Joint of `name` in `chain`; throws when the chain has none. */
export function humanF1CentresJoint(
  chain: readonly IAutoMovieHumanSegmentJoint[],
  name: string,
): IAutoMovieHumanSegmentJoint {
  const found: IAutoMovieHumanSegmentJoint | undefined = chain.find(
    (j: IAutoMovieHumanSegmentJoint): boolean => j.name === name,
  );
  if (found === undefined) throw new Error("the chain has no joint " + name);
  return found;
}
