import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicPose,
  IAutoMovieHumanF1Placement,
} from "@automovie/interface";

import { humanConicPoseRepose } from "../../conic/conic-pose/humanConicPoseRepose";
import { humanSegmentFrameToLocalDirection } from "../../kinematics/segment-frame/humanSegmentFrameToLocalDirection";
import { humanSegmentFrameToWorldDirection } from "../../kinematics/segment-frame/humanSegmentFrameToWorldDirection";
import { HUMAN_F1_PLACEMENT_REFERENCE } from "./HUMAN_F1_PLACEMENT_REFERENCE";
import { humanF1PlacementDirection } from "./humanF1PlacementDirection";
import { humanF1PlacementFrame } from "./humanF1PlacementFrame";
import { humanF1PlacementPath } from "./humanF1PlacementPath";
import { humanF1PlacementRuns } from "./humanF1PlacementRuns";

/**
 * `place` with the map of the family's stations from the reference pose to the pose, null where it is the identity: a station
 * constant read along a posed family (where a band lands, where a face ends) goes through it.
 *
 * @param family A stored family, or one derived from it that keeps its name, path and stations.
 * @param locals The person's coordinates of the path's centres in their segments' frames; absent, the stored ones.
 */
export function humanF1PlacementRepose(
  family: IAutoMovieHumanConicLoft.IFamily,
  at: IAutoMovieHumanF1Placement.IFrames = HUMAN_F1_PLACEMENT_REFERENCE,
  locals?: IAutoMovieHumanF1Placement.ILocals,
): IAutoMovieHumanConicPose.IReposeResult {
  const centres: AutoMovieVector3Tuple[] = humanF1PlacementPath(
    family.name,
    at,
    locals,
  );
  if (centres.length !== family.centres.length)
    throw new Error(
      "f1's table names " +
        centres.length +
        " centres for " +
        family.name +
        ", whose path has " +
        family.centres.length,
    );
  const segments: string[] = humanF1PlacementRuns(family.name);
  function carried(run: number, d: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return humanSegmentFrameToWorldDirection(
      humanF1PlacementFrame(segments[run]!, at),
      humanSegmentFrameToLocalDirection(
        humanF1PlacementFrame(segments[run]!),
        d,
      ),
    );
  }
  const posed: IReposePosed = humanConicPoseRepose(
    family,
    centres,
    humanF1PlacementDirection(family.name + ".up", at),
    carried,
    locals === undefined ? "pose" : "material",
    (run: number): boolean => segments[run] === "hand",
  );
  return {
    station: posed.station,
    family: {
      ...posed.family,
      ...(posed.family.reliefs === undefined
        ? {}
        : {
            reliefs: posed.family.reliefs.map(
              (
                relief: NonNullable<
                  IAutoMovieHumanConicLoft.IFamily["reliefs"]
                >[number],
              ): NonNullable<
                IAutoMovieHumanConicLoft.IFamily["reliefs"]
              >[number] => ({
                ...relief,
                axis: humanF1PlacementDirection(relief.name + ".axis", at),
                ...(relief.turn === undefined
                  ? {}
                  : { turn: humanF1PlacementDirection(relief.name + ".turn", at) }),
              }),
            ),
          }),
    },
  };
}

interface IReposePosed {
  family: IAutoMovieHumanConicLoft.IFamily;
  station: ((station: number) => number) | null;
}
