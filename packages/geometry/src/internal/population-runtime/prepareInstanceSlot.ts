import type {
  IAutoMovieInstanceSetPlacement,
  IAutoMovieInstanceSlot,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometrySurfaceGroundOperations } from "../../operations/AutoMovieGeometrySurfaceGroundOperations";
import { prepareLocalInstancePoint } from "./prepareLocalInstancePoint";
import { prepareSeededInstanceRotation } from "./prepareSeededInstanceRotation";
import { prepareSelectInstancePrototype } from "./prepareSelectInstancePrototype";
import { readInstanceSlot } from "./readInstanceSlot";

const prepareAxisAngle = AutoMovieGeometryQuaternion.prepareAxisAngle;
const prepareSurfaceGround = AutoMovieGeometrySurfaceGroundOperations.prepareSurfaceGround;

export function prepareInstanceSlot(
  instanceSet: IAutoMovieInstanceSetPlacement,
): (slot: number) => IAutoMovieInstanceSlot {
  const seeded: (slot: number) => IAutoMovieQuaternion =
    prepareSeededInstanceRotation(instanceSet);
  const radians: number = (instanceSet.facingDeg * Math.PI) / 180;
  const cosine: number = Math.cos(radians);
  const sine: number = Math.sin(radians);
  const facing = prepareAxisAngle({ x: 0, y: 1, z: 0 })(instanceSet.facingDeg);
  const ground =
    instanceSet.layout.kind === "scatter" && instanceSet.layout.ground !== undefined
      ? prepareSurfaceGround({
          height: instanceSet.layout.ground,
        })
      : undefined;
  const prototype = prepareSelectInstancePrototype(instanceSet);
  const point = prepareLocalInstancePoint(instanceSet);
  return (slot: number): IAutoMovieInstanceSlot =>
    readInstanceSlot(
      instanceSet,
      seeded,
      cosine,
      sine,
      facing,
      ground,
      prototype,
      point,
      slot,
    );
}
