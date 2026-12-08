import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { humanSegmentFrameToLocal } from "../../kinematics/segment-frame/humanSegmentFrameToLocal";

/**
 * The chain with the rigid child `joint` re-attached so its origin is `origin`, a point of the figure's frame: its offset becomes the
 * point in its parent's frame at `frames`; its rotation is kept. An origin equal to the child's own returns the given chain.
 *
 * @evidence contracts/development/implementation.md#principled-implementation A rigid child's offset is `A_parent^T (o - o_parent)`, the chain's own definition (`AutoMovieHumanSegmentFrame.relative`).
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One record replaced.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts An absent joint, a root joint or a missing parent frame is refused.
 * @evidence contracts/development/implementation.md#efficient-algorithms Linear in the chain's length.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work Every other record is borrowed.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources A changed result owns one array and one record.
 */
export function humanSkinDatumAttach(chain: readonly IAutoMovieHumanSegmentJoint[], frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>, joint: string, origin: AutoMovieVector3Tuple): readonly IAutoMovieHumanSegmentJoint[] {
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
          offset: humanSegmentFrameToLocal(parent, origin),
        }
      : entry),
  );
}
