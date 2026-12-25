import type {
  IAutoMovieModelProducts,
  IAutoMovieRigBend,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { rotateVector } from "../rotation/quaternion";

/**
 * State an end in the frame of the link that carries the one where its chain begins. Its
 * names stay as they are.
 *
 * @param within The link where the chain begins, in the frame of its carrier.
 */
export function carryEnd(
  end: IAutoMovieModelProducts.IStatedEnd,
  within: IAutoMovieRigidTransform,
): IAutoMovieModelProducts.IStatedEnd {
  const { rest, bend } = end;
  return {
    ...end,
    ...(rest && { rest: prepareCompose(within)(rest) }),
    ...(bend && { bend: carryBend(bend, within) }),
  };
}

function carryBend(
  bend: IAutoMovieRigBend,
  within: IAutoMovieRigidTransform,
): IAutoMovieRigBend {
  const turn = (way: IAutoMovieVector3): IAutoMovieVector3 =>
    rotateVector(within.rotation, way);
  if (bend.type !== "table")
    return { ...bend, direction: turn(bend.direction) };
  const point = preparePoint(within);
  return {
    ...bend,
    rows: bend.rows.map(({ place, direction }) => ({
      place: point(place),
      direction: turn(direction),
    })),
  };
}
