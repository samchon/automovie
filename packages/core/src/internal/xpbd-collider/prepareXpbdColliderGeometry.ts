import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { AutoMovieCoreXpbdCollider } from "../../physics/collision/AutoMovieCoreXpbdCollider";
import { preparePlaceShapeSupport } from "../physical-shape/support/preparePlaceShapeSupport";
import { prepareReadShapeSupport } from "../physical-shape/support/prepareReadShapeSupport";
import type { IPreparedXpbdColliderGeometry } from "./IPreparedXpbdColliderGeometry";
import { encloseXpbdColliderGeometry } from "./encloseXpbdColliderGeometry";

/** Capture the shape data shared by the collider's bounds and support reads. */
export function prepareXpbdColliderGeometry(
  shape: IAutoMoviePhysicalShape,
): IPreparedXpbdColliderGeometry {
  const box: AutoMovieCoreXpbdCollider.IBox = encloseXpbdColliderGeometry(
    shape,
  );
  const place: ReturnType<typeof preparePlaceShapeSupport> =
    preparePlaceShapeSupport(shape);
  const read: ReturnType<typeof prepareReadShapeSupport> =
    prepareReadShapeSupport(shape);
  return {
    box,
    support: (pose: IAutoMovieRigidTransform) => read(place(pose)),
  };
}
