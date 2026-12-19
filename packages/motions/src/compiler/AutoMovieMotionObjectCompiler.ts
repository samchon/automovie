import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSeated,
  IAutoMovieMotionMovement,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareObstacleBlocking } from "../internal/motion-compiler/certificate/prepareObstacleBlocking";
import { bindFilmPropJoints } from "../internal/motion-compiler/film/bindFilmPropJoints";
import { readFilmPropModel } from "../internal/motion-compiler/film/readFilmPropModel";
import { readObjectArticulateSite } from "../internal/motion-compiler/film/readObjectArticulateSite";
import { prepareGripFrame } from "../internal/motion-compiler/grip/prepareGripFrame";
import { prepareObjectHeldFit } from "../internal/motion-compiler/grip/prepareObjectHeldFit";

/** Compile object placement and seat references before binding a model. */
export namespace AutoMovieMotionObjectCompiler {
  /**
   * Resolve the placement once and bind each model's own local contacts and
   * joints: the model posed at stated travels and its one-site reader.
   */
  export function stage(
    subject: string,
    placement: IAutoMovieMotionHumanObject.IPlacement,
    movement?: IAutoMovieMotionMovement,
  ): (model: IAutoMovieMotionHumanObject.IModel) => IAutoMovieMotionHumanProp {
    const frame: IAutoMovieRigidTransform = stand(placement);
    const fixed: boolean | undefined = placement.fixed;
    return (model: IAutoMovieMotionHumanObject.IModel): IAutoMovieMotionHumanProp => {
      const { affordances, shapes } = readFilmPropModel(model);
      return bindFilmPropJoints({
        subject,
        model,
        movement,
        frame: { position: { ...frame.position }, rotation: { ...frame.rotation } },
        fixed,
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
        shapes,
        body: model.body ?? undefined,
        hasArticulations: model.hasArticulations,
      }).prop;
    };
  }

  /** Bind a named seat or the first seat of each supplied model. */
  export function seat(
    carrier: string,
    id?: string,
  ): (model: IAutoMovieMotionHumanObject.IModel) => IAutoMovieMotionHumanSeated.ISeat {
    return (model: IAutoMovieMotionHumanObject.IModel): IAutoMovieMotionHumanSeated.ISeat => {
      const seat: IAutoMovieAffordance | undefined = model.affordances?.find(
        (affordance: IAutoMovieAffordance): boolean =>
          affordance.kind === "seat" && (id ?? affordance.id) === affordance.id,
      );
      return {
        carrier,
        point: id,
        depth: seat?.depth,
        back: seat?.back,
        workingSeat: seat?.workingSeat,
        astride: seat?.astride,
        mount: seat?.mount,
        footrestPoints: seat?.footrests,
        handholdPoints: seat?.handholds,
      };
    };
  }

  /**
   * Prepare the world frame a grip holds a prop in, from the gripping bones.
   *
   * @param body The performer's body.
   * @param grip The grip.
   * @returns The reader of the grip's frame from resolved bones.
   */
  export function grip(
    body: IAutoMovieMotionHumanBody,
    grip: IAutoMovieMotionHumanObject.IGrip,
  ): (bones: IAutoMovieResolvedBones) => IAutoMovieRigidTransform {
    return prepareGripFrame(body, grip);
  }

  /**
   * Prepare the frame of a prop held in two hands at the given offsets.
   *
   * @param offsetA The prop's offset in the first hand.
   * @param offsetB The prop's offset in the second hand.
   * @returns The reader of the prop's frame from the two hands' frames.
   */
  export function held(
    offsetA: IAutoMovieRigidTransform,
    offsetB: IAutoMovieRigidTransform,
  ): (
    handA: IAutoMovieRigidTransform,
    handB: IAutoMovieRigidTransform,
  ) => IAutoMovieRigidTransform {
    return prepareObjectHeldFit(offsetA, offsetB);
  }

  /**
   * Prepare the test of which obstacle blocks a straight passage.
   *
   * @param obstacles The obstacles.
   * @param need What the passage needs to clear.
   * @returns The first block between two points, or none.
   */
  export function blocking(
    obstacles: readonly IAutoMovieMotionHumanObstacle[],
    need: IAutoMovieMotionHumanObstacle.INeed,
  ): (
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanObstacle.IBlock | null {
    return prepareObstacleBlocking(obstacles, need);
  }

  /**
   * Read a prop's articulated site reader from its bound articulation provider.
   *
   * @param prop The prop's articulation provider and site reader.
   * @returns The site reader, or none.
   */
  export function articulateSite(
    prop: Pick<IAutoMovieMotionHumanProp, "articulate" | "articulateSite">,
  ): IAutoMovieMotionHumanProp["articulateSite"] {
    return readObjectArticulateSite(prop);
  }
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
