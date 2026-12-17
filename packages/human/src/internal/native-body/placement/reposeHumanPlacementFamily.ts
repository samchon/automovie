import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicPose,
} from "@automovie/interface";

import { humanConicPoseRepose } from "../../conic/conic-pose/humanConicPoseRepose";
import { humanSegmentFrameToLocalDirection } from "../../kinematics/segment-frame/humanSegmentFrameToLocalDirection";
import { humanSegmentFrameToWorldDirection } from "../../kinematics/segment-frame/humanSegmentFrameToWorldDirection";
import type { IAutoMovieHumanF1Placement } from "../f1-contracts/IAutoMovieHumanF1Placement";
import type { IHumanPlacingTable } from "./IHumanPlacingTable";
import { resolveHumanPlacementDirection } from "./resolveHumanPlacementDirection";
import { resolveHumanPlacementFrame } from "./resolveHumanPlacementFrame";
import { resolveHumanPlacementPath } from "./resolveHumanPlacementPath";
import { resolveHumanPlacementRuns } from "./resolveHumanPlacementRuns";

/**
 * Repose a conic family from its reference segment frames to target segment
 * frames through an injected skeletal placement table.
 *
 * Mathematical basis (`Derived`):
 * - Each path centre transforms rigidly in its owning segment frame; each run's
 *   transverse basis rotates by `A_target A_ref^T` on that run's segment.
 * - `humanConicPoseRepose` preserves turn set-backs, computes the station map
 *   (or keeps material coordinates when `locals` carries segment-length edits),
 *   and propagates joint twist into the section chart roll.
 * - Every relief's `axis` and optional `turn` directions map rigidly through
 *   their owning segment frames.
 */
export function reposeHumanPlacementFamily(
  table: IHumanPlacingTable,
  family: IAutoMovieHumanConicLoft.IFamily,
  referenceFrames: IAutoMovieHumanF1Placement.IFrames,
  targetFrames: IAutoMovieHumanF1Placement.IFrames,
  locals?: IAutoMovieHumanF1Placement.ILocals,
  twistFreeSegment: string = "hand",
): IAutoMovieHumanConicPose.IReposeResult {
  const centres: AutoMovieVector3Tuple[] = resolveHumanPlacementPath(
    table,
    family.name,
    targetFrames,
    locals,
  );
  if (centres.length !== family.centres.length)
    throw new Error(
      "placement table names " +
        centres.length +
        " centres for " +
        family.name +
        ", whose path has " +
        family.centres.length,
    );
  const segments: string[] = resolveHumanPlacementRuns(table, family.name);
  function carried(
    run: number,
    d: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    const segment: string = segments[run]!;
    return humanSegmentFrameToWorldDirection(
      resolveHumanPlacementFrame(segment, targetFrames),
      humanSegmentFrameToLocalDirection(
        resolveHumanPlacementFrame(segment, referenceFrames),
        d,
      ),
    );
  }
  const posed: IAutoMovieHumanConicPose.IReposeResult = humanConicPoseRepose(
    family,
    centres,
    resolveHumanPlacementDirection(table, family.name + ".up", targetFrames),
    carried,
    locals === undefined ? "pose" : "material",
    (run: number): boolean => segments[run] === twistFreeSegment,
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
                axis: resolveHumanPlacementDirection(
                  table,
                  relief.name + ".axis",
                  targetFrames,
                ),
                ...(relief.turn === undefined
                  ? {}
                  : {
                      turn: resolveHumanPlacementDirection(
                        table,
                        relief.name + ".turn",
                        targetFrames,
                      ),
                    }),
              }),
            ),
          }),
    },
  };
}
