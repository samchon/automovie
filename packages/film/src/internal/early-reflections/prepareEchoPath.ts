import type {
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ECHO_FLAT } from "./ECHO_FLAT";
import type { IEchoBeam } from "./IEchoBeam";
import type { IReflector } from "./IReflector";
import type { IRoomEchoes } from "./IRoomEchoes";
import { holdsPlace } from "./holdsPlace";

/**
 * Prepare the way from a listener back to a source over the faces of one beam, the last one first.
 *
 * The straight line to the image counts where it meets each face inside its outline and no
 * other face stands before it.
 *
 * @param faces Every face of the room.
 * @returns A reader of the way, null where none exists.
 */
export function prepareEchoPath(
  faces: readonly IReflector[],
): (
  source: IAutoMovieVector3,
  listener: IAutoMovieVector3,
  beam: Pick<IEchoBeam, "face" | "image" | "before">,
) => IRoomEchoes.IPath | null {
  function blocked(
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
    left: IReflector | null,
    met: IReflector | null,
  ): boolean {
    return faces.some((face): boolean => {
      if (face === left || face === met) return false;
      const a: number = face.depth(from);
      const b: number = face.depth(to);
      return Math.min(a, b) < -ECHO_FLAT && Math.max(a, b) > ECHO_FLAT &&
        holdsPlace(face.outline, face.flatten(between(from, to, a / (a - b))));
    });
  }
  return (source, listener, beam): IRoomEchoes.IPath | null => {
    const losses: IRoomEchoes.ILoss[] = [];
    let from: IAutoMovieVector3 = listener;
    let left: IReflector | null = null;
    for (let at: typeof beam | null = beam; at; at = at.before) {
      const { face, image }: typeof beam = at;
      const a: number = face.depth(from);
      const b: number = face.depth(image);
      if (a <= ECHO_FLAT || b >= -ECHO_FLAT) return null;
      const met: IAutoMovieVector3 = between(from, image, a / (a - b));
      const place: IAutoMovieVector2 = face.flatten(met);
      if (!holdsPlace(face.outline, place)) return null;
      const { loss }: Pick<IReflector, "loss"> =
        face.patches.find((patch): boolean => holdsPlace(patch.outline, place)) ??
          face;
      if (loss === null || blocked(from, met, left, face)) return null;
      losses.push(loss);
      from = met;
      left = face;
    }
    return blocked(from, source, left, null)
      ? null
      : { image: beam.image, losses };
  };
}

/** The point at a share of the way from one point to another. */
function between(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  share: number,
): IAutoMovieVector3 {
  return {
    x: from.x + (to.x - from.x) * share,
    y: from.y + (to.y - from.y) * share,
    z: from.z + (to.z - from.z) * share,
  };
}
