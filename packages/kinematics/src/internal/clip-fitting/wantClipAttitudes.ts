import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { quaternionAt } from "../frame-reading/quaternionAt";
import type { IClipFrame } from "./IClipFrame";
import type { IClipJoint } from "./IClipJoint";

/**
 * The attitude that a link of the rig should have at each sample: the turn of the
 * recorded link from its compared attitude, laid over the compared attitude of the rig.
 *
 * Turns are carried over in the common space and not joint by joint. So a recorded link
 * without a partner hands its turn on to those below it.
 *
 * @reference [Godot](https://github.com/godotengine/godot): relative attitude transfer over a compared rest pose.
 * @param axes Turn from the axes of the recording to those of the map's place.
 */
export function wantClipAttitudes(
  { sources: [above, below], share, rest }: IClipJoint,
  frames: readonly IClipFrame[],
  compared: IClipFrame,
  axes: IAutoMovieQuaternion,
): readonly IAutoMovieQuaternion[] {
  const back: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse(axes);
  if (share >= 1) {
    if (below < 0) {
      const identityRest: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(rest);
      return frames.map(() => identityRest);
    }
    const tail: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
      AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryQuaternion.inverse(quaternionAt(compared.turns, 4 * below)), back),
      rest,
    );
    const offset: number = 4 * below;
    return frames.map((frame) =>
      AutoMovieGeometryQuaternion.normalize(
        AutoMovieGeometryQuaternion.multiply(
          AutoMovieGeometryQuaternion.multiply(axes, quaternionAt(frame.turns, offset)),
          tail,
        ),
      ),
    );
  }
  const tailAbove: IAutoMovieQuaternion | null = above < 0
    ? null
    : AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryQuaternion.inverse(quaternionAt(compared.turns, 4 * above)), back);
  const tailBelow: IAutoMovieQuaternion | null = below < 0
    ? null
    : AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryQuaternion.inverse(quaternionAt(compared.turns, 4 * below)), back);
  const offsetAbove: number = 4 * above;
  const offsetBelow: number = 4 * below;
  const identity: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.identity();
  return frames.map((frame) => {
    const turnAbove: IAutoMovieQuaternion = tailAbove === null
      ? identity
      : AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryQuaternion.multiply(axes, quaternionAt(frame.turns, offsetAbove)), tailAbove);
    const turnBelow: IAutoMovieQuaternion = tailBelow === null
      ? identity
      : AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryQuaternion.multiply(axes, quaternionAt(frame.turns, offsetBelow)), tailBelow);
    const turn: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.prepareSlerp(turnAbove, turnBelow)(share);
    return AutoMovieGeometryQuaternion.normalize(AutoMovieGeometryQuaternion.multiply(turn, rest));
  });
}
