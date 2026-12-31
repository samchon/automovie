import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { quaternionAt } from "../frame-reading/quaternionAt";
import { vectorAt } from "../frame-reading/vectorAt";
import type { IClipFrame } from "./IClipFrame";
import type { IClipSpot } from "./IClipSpot";
import { mirrorClipTurn } from "./mirrorClipTurn";

/** Where a frame on a link of the recording stands in its world. On a mirrored link it is mirrored with it. */
export function placeClipSpot(
  { places, turns, mirrors }: Pick<IClipFrame, "places" | "turns" | "mirrors">,
  { link, at }: IClipSpot,
): IAutoMovieRigidTransform {
  if (link < 0) return at;
  const mirror: number = mirrors[link]!;
  return AutoMovieGeometryRigidTransform.prepareCompose({ position: vectorAt(places, 3 * link), rotation: quaternionAt(turns, 4 * link) })(
    mirror > 0
      ? at
      : {
          position: { ...at.position, x: -at.position.x },
          rotation: mirrorClipTurn(at.rotation, mirror),
        },
  );
}
