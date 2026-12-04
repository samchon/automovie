import type { IAutoMovieHumanSegmentFrame, IAutoMovieHumanSegmentJoint } from "@automovie/interface";

import { matrix } from "./matrix";
import { relative } from "./relative";

export function chain(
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
          rotation: matrix(segment.frame),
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
        ...relative(parent, segment.frame),
      };
    },
  );
}
