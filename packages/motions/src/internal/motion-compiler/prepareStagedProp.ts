import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionMovement,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** Bind the starting transform and local contact normals once per staged prop. */
export function prepareStagedProp(
  subject: string,
  model: IAutoMovieMotionHumanObject.IModel,
  placement: IAutoMovieMotionHumanObject.IPlacement,
  movement?: IAutoMovieMotionMovement,
): IAutoMovieMotionHumanProp {
  const affordances: readonly IAutoMovieAffordance[] = model.affordances ?? [];
  return {
    subject,
    model,
    movement,
    frame: stand(placement),
    fixed: placement.fixed,
    affordances,
    points: Object.fromEntries(
      affordances.map(
        ({ id, frame }): [string, IAutoMovieMotionHumanProp.IPointsEntry] => [
          id,
          {
            point: frame.translation,
            normal: AutoMovieCoreQuaternion.rotateVector(frame.rotation, {
              x: 0,
              y: 1,
              z: 0,
            }),
          },
        ],
      ),
    ),
    shapes: model.shapes?.(),
    body: model.body ?? undefined,
    hasArticulations: model.hasArticulations,
  };
}

/** A placement as the world frame a prop states. */
function stand(
  placement: IAutoMovieMotionHumanObject.IPlacement,
): IAutoMovieRigidTransform {
  return placement.position === undefined
    ? {
        position: placement.at,
        rotation: AutoMovieCoreQuaternion.prepareAxisAngle({
          x: 0,
          y: 1,
          z: 0,
        })(placement.yaw),
      }
    : { position: placement.position, rotation: placement.rotation };
}
