import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { quaternionAt } from "../frame-reading/quaternionAt";
import { vectorAt } from "../frame-reading/vectorAt";
import type { IClipFrame } from "./IClipFrame";
import type { IClipLink } from "./IClipLink";
import { mirrorClipTurn } from "./mirrorClipTurn";

/**
 * Place the used links of the recording in its world, a parent before its children.
 *
 * Unequal scales are carried along the axes of each link without the shear that they
 * would make behind a turn.
 *
 * A mirror stays exact. With `F` for the signs of a parent's axes and `R` for the turn of its
 * child, `F R = (F R F) F`, and `F R F` is a turn again. Two mirrored axes are a half turn about the
 * third one, so of all signs one mirror along `+X` is left at most.
 *
 * @param local The transform of a link in its parent.
 */
export function sweepClipLinks(
  links: readonly IClipLink[],
  local: (link: IClipLink) => IAutoMovieTransform,
): Pick<IClipFrame, "places" | "turns" | "mirrors"> {
  const places: Float64Array = new Float64Array(3 * links.length);
  const turns: Float64Array = new Float64Array(4 * links.length);
  const mirrors: Float64Array = new Float64Array(links.length).fill(1);
  const scales: Float64Array = new Float64Array(3 * links.length);
  links.forEach((link, index) => {
    turns[4 * index + 3] = 1;
    if (!link.used) return;
    const { translation, rotation, scale }: IAutoMovieTransform = local(link);
    let place: IAutoMovieVector3 = translation;
    let turn: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(rotation);
    let size: IAutoMovieVector3 = scale;
    if (link.parent >= 0) {
      const above: IAutoMovieQuaternion = quaternionAt(turns, 4 * link.parent);
      const wide: IAutoMovieVector3 = vectorAt(scales, 3 * link.parent);
      place = AutoMovieGeometryVector3.add(
        vectorAt(places, 3 * link.parent),
        AutoMovieGeometryQuaternion.rotateVector(above, { x: wide.x * place.x, y: wide.y * place.y, z: wide.z * place.z }),
      );
      turn = AutoMovieGeometryQuaternion.normalize(AutoMovieGeometryQuaternion.multiply(above, mirrorClipTurn(turn, mirrors[link.parent]!)));
      size = { x: wide.x * size.x, y: wide.y * size.y, z: wide.z * size.z };
    }
    const [x, y, z]: readonly boolean[] = [size.x < 0, size.y < 0, size.z < 0];
    const isMirrored: boolean = (x !== y) !== z;
    // What is left of the signs beside a mirror along `+X` turns by half about the axis that keeps its own.
    if (y || z)
      turn = AutoMovieGeometryQuaternion.multiply(turn, { x: y && z ? 1 : 0, y: z && !y ? 1 : 0, z: y && !z ? 1 : 0, w: 0 });
    size = { x: isMirrored ? -Math.abs(size.x) : Math.abs(size.x), y: Math.abs(size.y), z: Math.abs(size.z) };
    mirrors[index] = isMirrored ? -1 : 1;
    places.set([place.x, place.y, place.z], 3 * index);
    turns.set([turn.x, turn.y, turn.z, turn.w], 4 * index);
    scales.set([size.x, size.y, size.z], 3 * index);
  });
  return { places, turns, mirrors };
}
