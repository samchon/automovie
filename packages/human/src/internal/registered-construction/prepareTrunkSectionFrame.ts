import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { humanSegmentFrameFromYZ } from "../kinematics/segment-frame/humanSegmentFrameFromYZ";
import { humanSegmentFrameToLocal } from "../kinematics/segment-frame/humanSegmentFrameToLocal";
import { humanSegmentFrameToWorld } from "../kinematics/segment-frame/humanSegmentFrameToWorld";

/**
 * Register a chart once on a directed bone. A station is a fraction of
 * bone length. Forward and lateral tissue offsets remain in mm. The neutral
 * sagittal chart uses the subject's left as the transverse reference.
 */
export function prepareTrunkSectionFrame(
  from: AutoMovieVector3Tuple,
  to: AutoMovieVector3Tuple,
  start: AutoMovieVector3Tuple,
  end: AutoMovieVector3Tuple,
): (centre: AutoMovieVector3Tuple) => IAutoMovieHumanSegmentFrame {
  const rest: AutoMovieVector3Tuple = V.sub(to, from);
  const bind: AutoMovieVector3Tuple = V.sub(end, start);
  const original: IAutoMovieHumanSegmentFrame = humanSegmentFrameFromYZ(from, rest, [0, 0, 1]);
  const frame: IAutoMovieHumanSegmentFrame = humanSegmentFrameFromYZ(start, bind, [0, 0, 1]);
  const length: number = V.norm(rest);
  const span: number = V.norm(bind);
  return (centre: AutoMovieVector3Tuple): IAutoMovieHumanSegmentFrame => {
    const [forward, along, lateral]: AutoMovieVector3Tuple = humanSegmentFrameToLocal(original, centre);
    const station: number = along / length;
    return {
      origin: humanSegmentFrameToWorld(frame, [forward, station * span, lateral]),
      axes: frame.axes,
    };
  };
}
