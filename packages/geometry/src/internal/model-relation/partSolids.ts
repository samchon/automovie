import type {
  IAutoMovieModelPart,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { realizeGeometry } from "../primitive-meshing/realizeGeometry";
import { identity } from "../rigid-transforms/transform/identity";

/** The solids of a part at rest in the frame of its model. A part without any is the hull of its mesh. */
export function partSolids(
  part: IAutoMovieModelPart,
  built: Readonly<Record<string, readonly IAutoMoviePhysicalShape[]>>,
): readonly IAutoMoviePhysicalShape[] {
  const own: readonly IAutoMoviePhysicalShape[] = Object.hasOwn(built, part.id)
    ? built[part.id]!
    : [];
  if (own.length) return own;
  const { positions } = realizeGeometry(part.geometry, "complete").mesh;
  const points: IAutoMovieVector3[] = [];
  for (let k: number = 0; k < positions.length; k += 3)
    points.push({ x: positions[k]!, y: positions[k + 1]!, z: positions[k + 2]! });
  const { translation: position, rotation } = part.transform ?? identity();
  return [
    {
      kind: "hull",
      id: part.id,
      material: "",
      points,
      transform: { position, rotation },
    },
  ];
}
