import type {
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { humanSegmentFrameWorld } from "../../kinematics/segment-frame/humanSegmentFrameWorld";

/**
 * Translate the skeletal root along vertical `+Y` so the ankle joint centre
 * (`footSegment` origin) stands at `referenceAnkleHeightMm` above the floor.
 *
 * Anatomical and mathematical basis (`Derived`):
 * - Because foot spread operates strictly in the horizontal sole plane, holding
 *   the ankle centre at its standing height keeps the plantar sole flush on the
 *   floor plane across thigh and shank length changes.
 * - Returns the input chain reference unchanged when `drop === 0`.
 */
export function standHumanSkeletonChain(
  chain: readonly IAutoMovieHumanSegmentJoint[],
  referenceAnkleHeightMm: number,
  footSegment: string = "foot",
): readonly IAutoMovieHumanSegmentJoint[] {
  // A parent-first chain can be walked backwards to recover only the
  // support leg. Other branches do not contribute to the ankle height.
  const support: IAutoMovieHumanSegmentJoint[] = [];
  let next: string | null = footSegment;
  for (let i: number = chain.length - 1; i >= 0 && next !== null; --i) {
    const joint: IAutoMovieHumanSegmentJoint = chain[i]!;
    if (joint.name !== next) continue;
    support.push(joint);
    next = joint.parent;
  }
  const frames: Map<string, IAutoMovieHumanSegmentFrame> =
    humanSegmentFrameWorld(support.reverse(), (): undefined => undefined);
  const foot: IAutoMovieHumanSegmentFrame | undefined = frames.get(footSegment);
  if (foot === undefined)
    throw new Error("standing root requires segment " + footSegment);
  const drop: number = referenceAnkleHeightMm - foot.origin[1];
  if (drop === 0) return chain;
  return chain.map(
    (joint: IAutoMovieHumanSegmentJoint): IAutoMovieHumanSegmentJoint =>
      joint.parent === null
        ? {
            ...joint,
            offset: [joint.offset[0], joint.offset[1] + drop, joint.offset[2]],
          }
        : joint,
  );
}
