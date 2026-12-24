import type { IAutoMovieQuaternion, IAutoMovieResolvedFrame, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { IFramePlace } from "./IFramePlace";
import { moveFrame } from "./moveFrame";
import { placeFrame } from "./placeFrame";

/** Place the asked frames with their velocities. A finding names the frame that has no place. */
export function placeFrames(props: AutoMovieKinematicsFrameReading.IProps): IAutoMovieStagingResult<readonly AutoMovieKinematicsFrameReading.IPlaced[]> {
  const known: Map<IAutoMovieResolvedFrame, AutoMovieKinematicsFrameReading.IPlaced> = new Map();
  const placed: AutoMovieKinematicsFrameReading.IPlaced[] = [];
  for (const [index, frame] of props.frames.entries()) {
    const before: AutoMovieKinematicsFrameReading.IPlaced | undefined = known.get(frame);
    if (before) {
      placed.push(before);
      continue;
    }
    const found: IAutoMovieStagingResult<IFramePlace> = placeFrame(props, frame);
    if (!found.success)
      return { ...found, errors: found.errors.map((error) => ({ ...error, segments: ["frames", index, ...error.segments] })) };
    const { position, rotation: { x, y, z, w } } = found.value.at;
    // One attitude has two quaternions. The one whose last component that is not 0 is positive is taken, so equal frames have equal bits.
    const turned: boolean = (w || x || y || z) < 0;
    const rotation: IAutoMovieQuaternion = turned ? { x: -x, y: -y, z: -z, w: -w } : { x, y, z, w };
    const one: AutoMovieKinematicsFrameReading.IPlaced = { at: { position, rotation }, velocity: moveFrame(props.bodies, props.links, found.value) };
    known.set(frame, one);
    placed.push(one);
  }
  return { success: true, value: placed };
}
