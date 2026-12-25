import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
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
 * @reference godotengine/godot@6b1d9928daae scene/3d/retarget_modifier_3d.cpp lines 90 to
 *   124 and 295 to 327, MIT. The formula of the turn over the compared pose. No code is taken.
 * @param axes Turn from the axes of the recording to those of the map's place.
 */
export function wantClipAttitudes(
  { sources: [above, below], share, rest }: IClipJoint,
  frames: readonly IClipFrame[],
  compared: IClipFrame,
  axes: IAutoMovieQuaternion,
): readonly IAutoMovieQuaternion[] {
  const back: IAutoMovieQuaternion = Q.inverse(axes);
  const since = (link: number, frame: IClipFrame): IAutoMovieQuaternion => link < 0
    ? Q.identity()
    : Q.multiply(
        Q.multiply(
          axes,
          Q.multiply(
            quaternionAt(frame.turns, 4 * link),
            Q.inverse(quaternionAt(compared.turns, 4 * link)),
          ),
        ),
        back,
      );
  return frames.map((frame) => {
    const turn: IAutoMovieQuaternion = share >= 1
      ? since(below, frame)
      : Q.prepareSlerp(since(above, frame), since(below, frame))(share);
    return Q.normalize(Q.multiply(turn, rest));
  });
}
