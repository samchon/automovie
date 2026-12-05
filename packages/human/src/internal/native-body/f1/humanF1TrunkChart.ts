import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanF1, IAutoMovieHumanSegmentFrame } from "@automovie/interface";
import type { IHumanF1Chart } from "./IHumanF1Chart";
import { humanF1PlacementFrame } from "../f1-placement/humanF1PlacementFrame";
import { humanSegmentFramePerpendicular } from "../../kinematics/segment-frame/humanSegmentFramePerpendicular";
import { humanSegmentFrameToLocal } from "../../kinematics/segment-frame/humanSegmentFrameToLocal";
import { humanSegmentFrameToLocalDirection } from "../../kinematics/segment-frame/humanSegmentFrameToLocalDirection";
import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";


/**
 * The trunk's chart of a point of the figure's frame at a pose: its station
 * along the trunk's path and its coordinates across it, `u` along the
 * chart's `up` and `v = u x t` as the engine charts a path, whose angle
 * `atan2(v, u)` is the chart's phase. The point is mapped into the pelvis's
 * frame, the trunk's own, and read there about the trunk's path, so a port
 * loop read through it follows a posed child and does not change when the
 * whole figure moves. The trunk's path is straight and its chart has no
 * roll.
 */
export function humanF1TrunkChart(
  placed: IAutoMovieHumanF1.IAssembly,
): (p: readonly number[]) => IHumanF1Chart {
  const pelvis: IAutoMovieHumanSegmentFrame = humanF1PlacementFrame(
    "pelvis",
    placed.frames,
  );
  const floor: AutoMovieVector3Tuple = humanSegmentFrameToLocal(
    pelvis,
    placed.body.trunk.centres[0]!,
  );
  const t: AutoMovieVector3Tuple = humanSegmentFrameUnit(
    AutoMovieEngineSolidVector.sub(
      humanSegmentFrameToLocal(
        pelvis,
        placed.body.trunk.centres[1]!,
      ),
      floor,
    ),
  );
  const u: AutoMovieVector3Tuple = humanSegmentFramePerpendicular(
    humanSegmentFrameToLocalDirection(pelvis, placed.body.trunk.up),
    t,
  );
  const v: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(u, t);
  return (p: readonly number[]): IHumanF1Chart => {
    const q: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
      humanSegmentFrameToLocal(pelvis, [p[0]!, p[1]!, p[2]!]),
      floor,
    );
    return {
      station: AutoMovieEngineSolidVector.dot(q, t),
      u: AutoMovieEngineSolidVector.dot(q, u),
      v: AutoMovieEngineSolidVector.dot(q, v),
    };
  };
}
