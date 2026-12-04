import type { IAutoMovieHumanF1Placement, IAutoMovieHumanSegmentJoint } from "@automovie/interface";
import { AutoMovieHumanF1Placement } from "../../../generation/AutoMovieHumanF1Placement";
import { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

import { map } from "./map";
import { lag } from "./lag";

export function carry(
  chain: readonly IAutoMovieHumanSegmentJoint[],
): readonly IAutoMovieHumanSegmentJoint[] {
  const frames: IAutoMovieHumanF1Placement.IFrames = AutoMovieHumanF1Placement.frames(
    undefined,
    chain,
  );
  const m: AutoMovieHumanPathRuns.IMap = map(frames);
  if (m === AutoMovieHumanPathRuns.identity) return chain;
  return chain.map(
    (joint: IAutoMovieHumanSegmentJoint): IAutoMovieHumanSegmentJoint =>
      joint.parent !== "thorax" || joint.name === "head"
        ? joint
        : {
            ...joint,
            offset: AutoMovieHumanSegmentFrame.add(
              joint.offset,
              lag(
                frames,
                m,
                AutoMovieHumanF1Placement.frame(joint.name).origin,
              ),
            ),
          },
  );
}
