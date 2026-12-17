import type {
  IAutoMovieModelConnection,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { quaternionClose } from "../shot-contract/quaternionClose";
import { vectorClose } from "../shot-contract/vectorClose";
import { distance } from "../vectors/vector3/distance";
import type { IModelContext } from "./IModelContext";
import { placeModelAnchor } from "./placeModelAnchor";

/**
 * Check that a connection between two placed parts holds. Like the loop
 * constraint of Drake `a09e1934c7` (`multibody/topology/spanning_forest.cc`,
 * `HandleLoopClosure`), it moves nothing.
 *
 * @throws {Error} If the two anchors differ by more than rounding.
 */
export function checkModelLoop(
  context: IModelContext,
  connection: IAutoMovieModelConnection,
): void {
  const parent: IAutoMovieRigidTransform = placeModelAnchor(
    context,
    connection.parent,
  );
  const child: IAutoMovieRigidTransform = placeModelAnchor(
    context,
    connection.child,
  );
  if (!vectorClose(parent.position, child.position))
    throw new Error(
      `its connection to "${connection.parent.part}" misses by ${distance(parent.position, child.position)} m, and another one already places it`,
    );
  if (!quaternionClose(parent.rotation, child.rotation))
    throw new Error(
      `its connection to "${connection.parent.part}" meets at another turn, and another one already places it`,
    );
}
