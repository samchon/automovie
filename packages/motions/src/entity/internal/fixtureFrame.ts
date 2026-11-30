import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/* The frames a fixture's readers return: level points and held placements. */
export namespace fixtureFrame {
  /*
   * A point in a placement's frame as a level frame at its world position.
   */
  export function place(
    placement: IAutoMovieRigidTransform,
    point: IAutoMovieVector3,
  ): IAutoMovieRigidTransform {
    const moved: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      placement.rotation,
      point,
    );
    return {
      position: {
        x: placement.position.x + moved.x,
        y: placement.position.y + moved.y,
        z: placement.position.z + moved.z,
      },
      rotation: { ...placement.rotation },
    };
  }

  /*
   * A fresh copy of a placement, so a reader cannot change the fixture's.
   */
  export function copy(
    placement: IAutoMovieRigidTransform,
  ): IAutoMovieRigidTransform {
    return {
      position: { ...placement.position },
      rotation: { ...placement.rotation },
    };
  }
}
