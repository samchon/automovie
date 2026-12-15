import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { QUADRUPED_SKELETON_INDEX } from "./QUADRUPED_SKELETON_INDEX";

/**
 * Curl a tail through a whole turn about its dock: each caudal joint, from the
 * dock out, turns by an equal share of the turn about its own base, so the last
 * bar takes the whole turn and no joint more than its share. A share of a
 * rotation keeps the rotation's axis, so each joint turns about the same
 * carried axis; the dm_control dog likewise spreads its tail's sagittal travel
 * over equal caudal joints (`QUADRUPED_CAUDAL_LIMIT`).
 *
 * @param frames Joint-end frames at the skeleton's places
 *   (`QUADRUPED_SKELETON_INDEX`), each caudal bar's at its base.
 * @param turn The whole turn, a unit rotation in the frames' space.
 * @returns The caudal bars' curled frames, in `AutoMovieArchetypeQuadrupedBody.TAIL`
 *   order.
 * @throws {RangeError} When a caudal bar has no frame.
 */
export function curlQuadrupedTail(
  frames: readonly (IAutoMovieTransform | undefined)[],
  turn: IAutoMovieQuaternion,
): IAutoMovieTransform[] {
  const caudal: readonly AutoMovieArchetypeQuadrupedBody.Bone[] =
    AutoMovieArchetypeQuadrupedBody.TAIL;
  const step: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareSlerp(
    AutoMovieCoreQuaternion.identity(),
    turn,
  )(1 / caudal.length);
  const rest: IAutoMovieTransform[] = caudal.map(
    (bone: AutoMovieArchetypeQuadrupedBody.Bone): IAutoMovieTransform => {
      const frame: IAutoMovieTransform | undefined =
        frames[QUADRUPED_SKELETON_INDEX[bone]];
      if (frame === undefined)
        throw new RangeError(`The tail has no ${bone} frame to curl`);
      return frame;
    },
  );
  const curled: IAutoMovieTransform[] = [];
  let carried: IAutoMovieQuaternion = AutoMovieCoreQuaternion.identity();
  let base: IAutoMovieVector3 = rest[0]!.translation;
  rest.forEach((frame: IAutoMovieTransform, k: number): void => {
    // The joint at this bar's base turns it, and every bar beyond, by one more share.
    if (k > 0)
      base = AutoMovieCoreVector3.add(
        base,
        AutoMovieCoreQuaternion.rotateVector(
          carried,
          AutoMovieCoreVector3.subtract(
            frame.translation,
            rest[k - 1]!.translation,
          ),
        ),
      );
    carried = AutoMovieCoreQuaternion.multiply(step, carried);
    curled.push({
      translation: base,
      rotation: AutoMovieCoreQuaternion.normalize(
        AutoMovieCoreQuaternion.multiply(carried, frame.rotation),
      ),
      scale: { ...frame.scale },
    });
  });
  return curled;
}
