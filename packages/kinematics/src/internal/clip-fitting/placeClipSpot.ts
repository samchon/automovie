import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IClipFrame } from "./IClipFrame";
import type { IClipSpot } from "./IClipSpot";
import { clipPlaceAt } from "./clipPlaceAt";
import { clipTurnAt } from "./clipTurnAt";
import { mirrorClipTurn } from "./mirrorClipTurn";

/** Where a frame on a link of the recording stands in its world. On a mirrored link it is mirrored with it. */
export function placeClipSpot(
  { places, turns, mirrors }: Pick<IClipFrame, "places" | "turns" | "mirrors">,
  { link, at }: IClipSpot,
): IAutoMovieRigidTransform {
  if (link < 0) return at;
  const mirror: number = mirrors[link]!;
  return Rigid.prepareCompose({ position: clipPlaceAt(places, 3 * link), rotation: clipTurnAt(turns, 4 * link) })(
    mirror > 0
      ? at
      : {
          position: { ...at.position, x: -at.position.x },
          rotation: mirrorClipTurn(at.rotation, mirror),
        },
  );
}
