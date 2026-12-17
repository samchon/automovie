import type {
  IAutoMovieModelConnection,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVector } from "../rotation/quaternion/rotateVector";
import { quaternionClose } from "../shot-contract/quaternionClose";
import { distance } from "../vectors/vector3/distance";
import { dot } from "../vectors/vector3/dot";
import { subtract } from "../vectors/vector3/subtract";
import type { IModelContext } from "./IModelContext";
import { placeModelAnchor } from "./placeModelAnchor";

/**
 * Check that a connection between two placed parts holds. Like the loop
 * constraint of Drake `a09e1934c7` (`multibody/topology/spanning_forest.cc`,
 * `HandleLoopClosure`), it moves nothing.
 *
 * The error is that of Simbody's weld `eb21c4925a`
 * (`Simbody/src/ConstraintImpl.h`, `calcPositionErrorsVirtual`): three position
 * differences and three dot products of crossed axes. The products miss half
 * turns, which {@link quaternionClose} refuses.
 *
 * @throws {Error} If the two anchors differ by more than {@link CLOSED}.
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
  const subject: string = `its connection to ${JSON.stringify(connection.parent.part)}, which does not place it,`;
  if (
    Object.values(subtract(child.position, parent.position)).some(
      (error: number): boolean => !(Math.abs(error) <= CLOSED),
    )
  )
    throw new Error(
      `${subject} misses by ${distance(parent.position, child.position)} m: the parent's anchor stands at ${write(parent.position)} and the child's at ${write(child.position)}`,
    );
  const crossed: number[] = (
    [
      ["x", "y"],
      ["y", "z"],
      ["z", "x"],
    ] as const
  ).map(([own, other]): number =>
    dot(axis(child.rotation, own), axis(parent.rotation, other)),
  );
  if (
    crossed.some((error: number): boolean => !(Math.abs(error) <= CLOSED)) ||
    !quaternionClose(parent.rotation, child.rotation)
  )
    throw new Error(
      `${subject} meets at another turn: the parent's anchor has ${JSON.stringify(parent.rotation)} and the child's ${JSON.stringify(child.rotation)}`,
    );
}

/**
 * The largest error of an assembled model: OpenSim `7e60ab548b` asks Simbody's
 * assembler for an accuracy of 1e-9 (`OpenSim/Simulation/Model/Model.cpp`),
 * whose tolerance is a tenth of it (`simbody/internal/Assembler.h`,
 * `getErrorToleranceInUse`).
 */
const CLOSED: number = 1e-10;

function axis(
  rotation: IAutoMovieQuaternion,
  name: "x" | "y" | "z",
): IAutoMovieVector3 {
  return rotateVector(rotation, { x: 0, y: 0, z: 0, [name]: 1 });
}

function write({ x, y, z }: IAutoMovieVector3): string {
  return `(${x}, ${y}, ${z})`;
}
