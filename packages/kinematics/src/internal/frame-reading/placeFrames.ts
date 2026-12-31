import type { AutoMovieGeometryFrameRuleOperations } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrame,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { moveFrame } from "./moveFrame";
import { placeFrame } from "./placeFrame";

/** Place the asked frames with their velocities. A finding names the frame that has no place, or for which one was assumed. */
export function placeFrames(
  props: AutoMovieKinematicsFrameReading.IProps,
): IAutoMovieStagingResult<readonly AutoMovieKinematicsFrameReading.IPlaced[]> {
  const known = props.frames.length > 1 ? new Map<IAutoMovieResolvedFrame, {
    readonly value: AutoMovieKinematicsFrameReading.IPlaced;
    readonly warnings: readonly StagedFinding[];
  }>() : undefined;
  const placed: AutoMovieKinematicsFrameReading.IPlaced[] = [];
  const warnings: StagedFinding[] = [];
  for (const [index, frame] of props.frames.entries()) {
    // The calculation belongs to a frame, the finding to every use of it.
    const within = (one: StagedFinding): StagedFinding => ({
      ...one,
      segments: ["frames", index, ...one.segments],
    });
    const before = known?.get(frame);
    if (before) {
      placed.push(before.value);
      for (const warning of before.warnings) warnings.push(within(warning));
      continue;
    }
    const found: IAutoMovieStagingResult<AutoMovieGeometryFrameRuleOperations.IFramePlace> = placeFrame(
      props,
      frame,
      true,
    );
    for (const warning of found.warnings ?? []) warnings.push(within(warning));
    if (!found.success) return {
      success: false,
      value: null,
      errors: found.errors.map(within),
      ...(warnings.length > 0 ? { warnings } : {}),
    };
    const { position, rotation: { x, y, z, w } } = found.value.at;
    // One attitude has two quaternions. The one whose last component that is not 0 is positive is taken, so equal frames have equal bits.
    const turned: boolean = (w || x || y || z) < 0;
    const rotation: IAutoMovieQuaternion = turned
      ? { x: -x, y: -y, z: -z, w: -w }
      : { x, y, z, w };
    const one: AutoMovieKinematicsFrameReading.IPlaced = {
      at: { position, rotation },
      velocity: moveFrame(props.links, found.value),
    };
    known?.set(frame, { value: one, warnings: found.warnings ?? [] });
    placed.push(one);
  }
  return {
    success: true,
    value: placed,
    ...(warnings.length > 0 ? { warnings } : {}),
  };
}
