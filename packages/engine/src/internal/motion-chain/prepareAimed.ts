import type { IAutoMovieVector3, IAutoMovieRigidTransform } from "@automovie/interface";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

import type { ILink } from "./ILink";
import type { IAimed } from "./IAimed";
import type { IAimRay } from "./IAimRay";

export function prepareAimed(
  links: readonly ILink[],
  axis: IAutoMovieVector3,
  offset: IAutoMovieRigidTransform | undefined,
): IAimed {
  const unit: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(axis);
  if (!(AutoMovieEngineVector3.length(unit) > 0))
    throw new RangeError("Give the aim a finite nonzero axis.");
  const direction: IAutoMovieVector3 =
    offset === undefined
      ? unit
      : AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.normalize(offset.rotation),
          unit,
        );
  const origin: IAutoMovieVector3 | undefined =
    offset === undefined
      ? undefined
      : AutoMovieEngineVector3.copy(offset.position);
  function ray(tip: IAutoMovieRigidTransform): IAimRay {
    return {
      origin:
        origin === undefined
          ? tip.position
          : AutoMovieEngineVector3.add(
              tip.position,
              AutoMovieEngineQuaternion.rotateVector(tip.rotation, origin),
            ),
      direction: AutoMovieEngineQuaternion.rotateVector(
        tip.rotation,
        direction,
      ),
    };
  }
  return {
    ray,
    read: (parent, rotations): IAimRay => {
      let tip: IAutoMovieRigidTransform = parent;
      for (let i: number = 0; i < links.length; ++i)
        tip = links[i]!.child(tip, rotations[i]!);
      return ray(tip);
    },
  };
}
