import type {
  IAutoMovieModelAnchor,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { modelAnchor } from "../model-runtime/modelAnchor";
import { facing } from "../rigid-transforms/transform/facing";
import { rotateVector, turnXYZ } from "../rotation/quaternion";
import { add, cross, normalize, subtract } from "../vectors/vector3";

function unresolvedEnd(): never {
  throw new RangeError("Resolve bar endpoints before constructing their common form");
}

/**
 * The point of an anchor that is already read in the frame of its own part.
 *
 * A local cast uses the same stop frame as a placed anchor. Its ray and stops
 * must be independent of other parts, contacts and assembly bounds.
 */
export function resolvedEnd(anchor: IAutoMovieModelAnchor): IAutoMovieVector3 {
  if (anchor.part !== null) return unresolvedEnd();
  if (anchor.cast)
    return modelAnchor(anchor, unresolvedEnd, unresolvedEnd, unresolvedEnd).translation;
  const position: IAutoMovieVector3 = { x: 0, y: 0, z: 0, ...anchor.offset };
  if ([anchor.turn, anchor.facing, anchor.until].filter(Boolean).length > 1)
    throw new RangeError("An anchor takes one turn");
  if (anchor.until !== undefined)
    throw new RangeError("Resolve plane-stopped bar endpoints before constructing their common form");
  if (anchor.reach === undefined) return position;

  let rotation: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  if (anchor.turn !== undefined) {
    rotation = turnXYZ(anchor.turn);
  } else if (anchor.facing !== undefined) {
    const { out, along } = anchor.facing;
    if (typeof along === "string") {
      const x: IAutoMovieVector3 = {
        x: Number(along === "x"),
        y: Number(along === "y"),
        z: Number(along === "z"),
      };
      rotation = facing(position, cross(x, cross(out, x)), x).rotation;
    } else if (along && "to" in along) {
      const x: IAutoMovieVector3 = normalize(subtract(resolvedEnd(along.to), position));
      rotation = facing(position, cross(x, cross(out, x)), x).rotation;
    } else {
      rotation = facing({ x: 0, y: 0, z: 0 }, out, along ?? { x: 1, y: 0, z: 0 }).rotation;
    }
  }
  return add(position, rotateVector(rotation, { x: 0, y: 0, z: 0, ...anchor.reach }));
}
