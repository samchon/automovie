import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { axisAngle } from "../rotation/quaternion/axisAngle";
import { multiply } from "../rotation/quaternion/multiply";
import { normalize } from "../rotation/quaternion/normalize";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { solveCirclePlane } from "../rotation/rotationOperations/solveCirclePlane";
import { subtract } from "../vectors/vector3/subtract";
import type { IModelContext } from "./IModelContext";
import { MODEL_ORIGIN } from "./MODEL_ORIGIN";
import { orientModelAnchor } from "./orientModelAnchor";
import { relateModelPart } from "./properties/relateModelPart";

/**
 * The corner of a part that reaches the floor first when the model turns about
 * the `+X` of a frame, with `+X` along that axis and `+Y` facing down at that
 * moment.
 *
 * Each corner's turn is the circle and plane of {@link solveCirclePlane}, and
 * the first corner has the least.
 *
 * @param about The frame, in the model.
 * @returns The contact's frame in the model at rest.
 * @throws {Error} If the part has a round solid or no corner reaches the floor.
 */
export function touchModelPart(
  context: IModelContext,
  name: string,
  about: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const axis: IAutoMovieVector3 = rotateVector(about.rotation, {
    x: 1,
    y: 0,
    z: 0,
  });
  let first: IAutoMovieVector3 | null = null;
  let least: number = Infinity;
  for (const [{ cell }, frame] of relateModelPart(context, name, MODEL_ORIGIN)
    .solids) {
    if (cell === null)
      throw new Error(
        `"${name}" is round, so it has no corner to touch the floor with`,
      );
    const place: (point: IAutoMovieVector3) => IAutoMovieVector3 =
      preparePoint(frame);
    for (const point of cell.points) {
      const corner: IAutoMovieVector3 = place(point);
      for (const turn of solveCirclePlane(
        { x: 0, y: 1, z: 0 },
        subtract(corner, about.position),
        axis,
        -about.position.y,
      )) {
        const forward: number = turn < 0 ? turn + 2 * Math.PI : turn;
        if (forward >= least) continue;
        first = corner;
        least = forward;
      }
    }
  }
  if (first === null)
    throw new Error(`no corner of "${name}" reaches the floor in that turn`);
  return {
    position: first,
    rotation: normalize(
      multiply(
        axisAngle(axis, (-least * 180) / Math.PI),
        orientModelAnchor(
          { out: { x: 0, y: -1, z: 0 }, along: axis },
          (): IAutoMovieVector3 => axis,
        ),
      ),
    ),
  };
}
