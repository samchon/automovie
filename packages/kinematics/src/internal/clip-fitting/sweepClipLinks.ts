import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { IClipFrame } from "./IClipFrame";
import type { IClipLink } from "./IClipLink";
import { clipPlaceAt } from "./clipPlaceAt";
import { clipTurnAt } from "./clipTurnAt";

/**
 * Place the used links of the recording in its world, a parent before its children.
 *
 * Unequal scales are carried along the axes of each link without the shear that they
 * would make behind a turn.
 *
 * @param local The transform of a link in its parent.
 */
export function sweepClipLinks(
  links: readonly IClipLink[],
  local: (link: IClipLink) => IAutoMovieTransform,
): Pick<IClipFrame, "places" | "turns"> {
  const places: Float64Array = new Float64Array(3 * links.length);
  const turns: Float64Array = new Float64Array(4 * links.length);
  const scales: Float64Array = new Float64Array(3 * links.length);
  links.forEach((link, index) => {
    turns[4 * index + 3] = 1;
    if (!link.used) return;
    const { translation, rotation, scale }: IAutoMovieTransform = local(link);
    let place: IAutoMovieVector3 = translation;
    let turn: IAutoMovieQuaternion = Q.normalize(rotation);
    let size: IAutoMovieVector3 = scale;
    if (link.parent >= 0) {
      const above: IAutoMovieQuaternion = clipTurnAt(turns, 4 * link.parent);
      const wide: IAutoMovieVector3 = clipPlaceAt(scales, 3 * link.parent);
      place = V.add(
        clipPlaceAt(places, 3 * link.parent),
        Q.rotateVector(above, { x: wide.x * place.x, y: wide.y * place.y, z: wide.z * place.z }),
      );
      turn = Q.normalize(Q.multiply(above, turn));
      size = { x: wide.x * size.x, y: wide.y * size.y, z: wide.z * size.z };
    }
    places.set([place.x, place.y, place.z], 3 * index);
    turns.set([turn.x, turn.y, turn.z, turn.w], 4 * index);
    scales.set([size.x, size.y, size.z], 3 * index);
  });
  return { places, turns };
}
