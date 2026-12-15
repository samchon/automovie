import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import type { IAimRay } from "./IAimRay";
import type { IAimed } from "./IAimed";
import type { ILink } from "./ILink";

export function prepareAimed(
  links: readonly ILink[],
  axis: IAutoMovieVector3,
  offset: IAutoMovieRigidTransform | undefined,
): IAimed {
  const unit: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(axis);
  if (AutoMovieCoreVector3.length(unit) === 0)
    throw new RangeError("Give the aim a nonzero axis.");
  const direction: IAutoMovieVector3 =
    offset === undefined
      ? unit
      : AutoMovieCoreQuaternion.rotateVector(
          AutoMovieCoreQuaternion.normalize(offset.rotation),
          unit,
        );
  const origin: IAutoMovieVector3 | undefined =
    offset === undefined
      ? undefined
      : AutoMovieCoreVector3.copy(offset.position);
  function ray(tip: IAutoMovieRigidTransform): IAimRay {
    return {
      origin:
        origin === undefined
          ? tip.position
          : AutoMovieCoreVector3.add(
              tip.position,
              AutoMovieCoreQuaternion.rotateVector(tip.rotation, origin),
            ),
      direction: AutoMovieCoreQuaternion.rotateVector(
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
