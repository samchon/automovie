import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import type { IVehicleFront } from "./IVehicleFront";
import { VEHICLE_FRONT_BAND } from "./VEHICLE_FRONT_BAND";
import { refuseVehicleFrontContact } from "./refuseVehicleFrontContact";

/**
 * Read a car's front.
 *
 * @param reader The resolved car.
 * @param vehicle The car's subject id.
 * @param edge The affordance at the top of its leading edge, when named.
 * @returns The front.
 * @throws When the car has no colliders, no trajectory, or no affordance of
 *   that name.
 */
export function readVehicleFront(
  reader: IAutoMovieMotionHumanPropReader,
  vehicle: string,
  edge?: string,
): IVehicleFront {
  if (reader.prop.motion === undefined)
    throw refuseVehicleFrontContact(vehicle, `${vehicle} has no trajectory; it never moves`);
  const shapes: readonly IAutoMoviePhysicalShape[] | undefined =
    reader.prop.shapes;
  if (shapes === undefined || shapes.length === 0)
    throw refuseVehicleFrontContact(
      vehicle,
      `${vehicle} has no colliders to read a front from`,
    );
  const still: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const bounds: IAutoMoviePhysicalShapeBounds.IResult[] = shapes.map(
    (shape: IAutoMoviePhysicalShape): IAutoMoviePhysicalShapeBounds.IResult =>
      AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(still),
  );
  const foremost: number = Math.max(
    ...bounds.map(
      (b: IAutoMoviePhysicalShapeBounds.IResult): number => b.max.z,
    ),
  );
  const face: IAutoMoviePhysicalShapeBounds.IResult[] = bounds.filter(
    (b: IAutoMoviePhysicalShapeBounds.IResult): boolean =>
      b.max.z >= foremost - VEHICLE_FRONT_BAND,
  );
  let top: number = Math.max(
    ...face.map(
      (b: IAutoMoviePhysicalShapeBounds.IResult): number => b.max.y,
    ),
  );
  let front: number = foremost;
  if (edge !== undefined) {
    const named: IAutoMovieAffordance | undefined =
      reader.prop.affordances?.find(
        (item: IAutoMovieAffordance): boolean => item.id === edge,
      );
    if (named === undefined)
      throw refuseVehicleFrontContact(vehicle, `${vehicle} has no affordance ${edge}`);
    top = named.frame.translation.y;
    front = named.frame.translation.z;
  }
  // The bonnet: the face collider whose top is the leading edge.
  const bonnet: IAutoMoviePhysicalShapeBounds.IResult = face.reduce(
    (
      a: IAutoMoviePhysicalShapeBounds.IResult,
      b: IAutoMoviePhysicalShapeBounds.IResult,
    ): IAutoMoviePhysicalShapeBounds.IResult => (b.max.y > a.max.y ? b : a),
  );
  return {
    front,
    top,
    bottom: Math.min(
      ...face.map(
        (b: IAutoMoviePhysicalShapeBounds.IResult): number => b.min.y,
      ),
    ),
    half: Math.max(
      ...face.map((b: IAutoMoviePhysicalShapeBounds.IResult): number =>
        Math.max(-b.min.x, b.max.x),
      ),
    ),
    length: bonnet.max.z - bonnet.min.z,
    roof: Math.max(
      ...bounds.map(
        (b: IAutoMoviePhysicalShapeBounds.IResult): number => b.max.y,
      ),
    ),
  };
}
