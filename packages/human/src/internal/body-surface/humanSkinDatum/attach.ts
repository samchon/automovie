import type { AutoMovieVector3Tuple, IAutoMovieHumanSegmentFrame, IAutoMovieHumanSegmentJoint } from "@automovie/interface";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

export function attach(chain: readonly IAutoMovieHumanSegmentJoint[], frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>, joint: string, origin: AutoMovieVector3Tuple): readonly IAutoMovieHumanSegmentJoint[] {
  const index: number = chain.findIndex(
    (entry: IAutoMovieHumanSegmentJoint): boolean => entry.name === joint,
  );
  const record: IAutoMovieHumanSegmentJoint | undefined = chain[index];
  if (record === undefined || record.parent === null) throw new Error("skin datum attaches only a present child joint: " + joint);
  const parent: IAutoMovieHumanSegmentFrame | undefined = frames.get(
    record.parent,
  );
  const own: IAutoMovieHumanSegmentFrame | undefined = frames.get(joint);
  if (parent === undefined || own === undefined) throw new Error("skin datum needs the frames of " + joint + " and its parent");
  if (own.origin.every((x: number, k: number): boolean => Object.is(x, origin[k]))) return chain;
  return chain.map(
    (entry: IAutoMovieHumanSegmentJoint, k: number): IAutoMovieHumanSegmentJoint => (k === index
      ? {
          ...entry,
          offset: AutoMovieHumanSegmentFrame.toLocal(parent, origin),
        }
      : entry),
  );
}
