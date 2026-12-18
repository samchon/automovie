import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { axisAngle } from "../rotation/quaternion/axisAngle";
import { multiply } from "../rotation/quaternion/multiply";
import { normalize } from "../rotation/quaternion/normalize";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { IModelContext } from "./IModelContext";
import { MODEL_ORIGIN } from "./MODEL_ORIGIN";
import { ModelTouchError } from "./ModelTouchError";
import { firstModelTurn } from "./firstModelTurn";
import { orientModelAnchor } from "./orientModelAnchor";
import { relateModelPart } from "./properties/relateModelPart";

/**
 * The corner of a part that reaches the floor first when the model turns about
 * the `+X` of a frame, with `+X` along that axis and `+Y` facing down at that
 * moment.
 *
 * The first corner is the one with the least {@link firstModelTurn}.
 *
 * @param about The frame, in the model.
 * @param most The farthest turn, degrees.
 * @returns The contact's frame in the model at rest.
 * @throws {ModelTouchError} If no corner reaches the floor in that turn.
 * @throws {Error} If the part has a round solid.
 */
export function touchModelPart(
  context: IModelContext,
  name: string,
  about: IAutoMovieRigidTransform,
  most: number = 360,
): IAutoMovieRigidTransform {
  if (!(most > 0 && most <= 360))
    throw new Error(`a turn of at most ${most} degrees is not within 0 to 360`);
  const farthest: number = (most * Math.PI) / 180;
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
      const turn: number | null = firstModelTurn(
        about.position,
        axis,
        corner,
        MODEL_ORIGIN,
      );
      if (turn === null || turn >= least || turn > farthest) continue;
      first = corner;
      least = turn;
    }
  }
  if (first === null)
    throw new ModelTouchError(
      `no corner of "${name}" reaches the floor in that turn`,
    );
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
