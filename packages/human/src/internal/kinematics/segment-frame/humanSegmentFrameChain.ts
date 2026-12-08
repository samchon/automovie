import type {
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { humanSegmentFrameMatrix } from "./humanSegmentFrameMatrix";
import { humanSegmentFrameRelative } from "./humanSegmentFrameRelative";

/**
 * Convert parent-first frames in common figure coordinates into parent-local
 * joint offsets and reference rotations. A root retains figure coordinates.
 */
export function humanSegmentFrameChain(
  segments: IAutoMovieHumanSegmentFrame.ChainSegments,
): IAutoMovieHumanSegmentJoint[] {
  const placed: Map<string, IAutoMovieHumanSegmentFrame> = new Map();
  return segments.map(
    (segment: {
      name: string;
      parent: string | null;
      frame: IAutoMovieHumanSegmentFrame;
    }): IAutoMovieHumanSegmentJoint => {
      placed.set(segment.name, segment.frame);
      if (segment.parent === null)
        return {
          name: segment.name,
          parent: null,
          offset: [...segment.frame.origin],
          rotation: humanSegmentFrameMatrix(segment.frame),
        };
      const parent: IAutoMovieHumanSegmentFrame | undefined = placed.get(
        segment.parent,
      );
      if (parent === undefined)
        throw new Error(
          "Segment " +
            segment.name +
            " precedes its parent " +
            segment.parent,
        );
      return {
        name: segment.name,
        parent: segment.parent,
        ...humanSegmentFrameRelative(parent, segment.frame),
      };
    },
  );
}
