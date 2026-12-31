import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedCamera,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { IPlacement } from "./IPlacement";
import { aimRotation } from "./aimRotation";
import { fitGroup } from "./fitGroup";
import { fitPair } from "./fitPair";
import { fitSingle } from "./fitSingle";

export function placeCamera(
  input: IPlacement,
  work?: IAutoMovieWorkObserver,
): IAutoMovieResolvedCamera | null {
  work?.debit("attempts");
  if (input.type === "single") return fitSingle(input, input.gate, work);
  if (input.type === "pair") return fitPair(input, work);
  const { parent, origin, aim, group } = input;
  const frame: IAutoMovieResolvedCamera = parent
    ? {
        position: AutoMovieGeometryVector3.add(
          parent.position,
          AutoMovieGeometryQuaternion.rotateVector(
            parent.rotation,
            origin.position,
          ),
        ),
        rotation: AutoMovieGeometryQuaternion.multiply(
          parent.rotation,
          origin.rotation,
        ),
      }
    : origin;
  const { x, y, z, w } = frame.rotation;
  if (AutoMovieGeometryMath.hypot(x, y, z, w) === 0) return null;
  const normalized: IAutoMovieResolvedCamera = {
    position: frame.position,
    rotation: AutoMovieGeometryQuaternion.normalize(frame.rotation),
  };
  const rotation: IAutoMovieQuaternion | null = aim
    ? aimRotation(normalized, aim.point, aim.track, aim.up)
    : normalized.rotation;
  if (!rotation) return null;
  return group
    ? fitGroup(rotation, group.projection, group.points, work)
    : { position: frame.position, rotation };
}
