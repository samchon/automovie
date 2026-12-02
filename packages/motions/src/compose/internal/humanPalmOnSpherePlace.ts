import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanPalmOnSpherePlace } from "./IHumanPalmOnSpherePlace";
import type { IHumanPalmOnSphereAxes } from "./IHumanPalmOnSphereAxes";

/*
 * The place moved round the sphere by two turns of its contact direction.
 * Parameter radius: The sphere's radius, metres.
 * Parameter named: The turns' axes a law names; across and along the
 * fingers when absent.
 * Returns: The reader of the place, its point on the sphere, its facing the
 * sphere's inward normal there, and its fingers carried by the same turn, from
 * the law's preferred place and the first and the second turn, degrees.
 */
export function prepareHumanPalmOnSpherePlace(
  radius: number,
  named?: IHumanPalmOnSphereAxes,
): (
  at: IHumanPalmOnSpherePlace,
  first: number,
  second: number,
) => IHumanPalmOnSpherePlace {
  return (
    at: IHumanPalmOnSpherePlace,
    first: number,
    second: number,
  ): IHumanPalmOnSpherePlace => {
    if (first === 0 && second === 0) return at;
    const facing: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      at.facing,
    );
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      at.point,
      AutoMovieEngineVector3.scale(facing, radius),
    );
    const outward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      facing,
      -1,
    );
    const turns: IHumanPalmOnSphereAxes = named ?? defaults(outward, at.forward);
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.prepareAxisAngle(turns.second)(second),
      AutoMovieEngineQuaternion.prepareAxisAngle(turns.first)(first),
    );
    const direction: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      turn,
      outward,
    );
    return {
      point: AutoMovieEngineVector3.add(
        centre,
        AutoMovieEngineVector3.scale(direction, radius),
      ),
      facing: AutoMovieEngineVector3.scale(direction, -1),
      forward: AutoMovieEngineQuaternion.rotateVector(turn, at.forward),
    };
  };
}

/*
 * The default turns of a contact direction: across the fingers, then along
 * them, each square to the direction.
 */
function defaults(
  outward: IAutoMovieVector3,
  forward: IAutoMovieVector3,
): IHumanPalmOnSphereAxes {
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      forward,
      AutoMovieEngineVector3.scale(
        outward,
        AutoMovieEngineVector3.dot(forward, outward),
      ),
    ),
  );
  return {
    first: AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.cross(outward, along),
    ),
    second: along,
  };
}
