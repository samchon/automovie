import type { IAutoMovieModelPart } from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";

/**
 * A limb's terminal radius: its round bar's, as the ride pose admits it.
 */
export function roundQuadrupedPoleSwing(
  limb: AutoMovieArchetypeQuadrupedBody.Limb,
  parts: readonly IAutoMovieModelPart[],
): number {
  const terminal: IAutoMovieModelPart | undefined = parts.find(
    (part: IAutoMovieModelPart): boolean =>
      part.id === AutoMovieArchetypeQuadrupedBody.BONES[limb][3],
  );
  if (
    terminal?.geometry.type !== "primitive" ||
    (terminal.geometry.shape.type !== "cylinder" &&
      terminal.geometry.shape.type !== "capsule")
  )
    throw new RangeError(`The ${limb} terminal solid is not a rigid bar`);
  return terminal.geometry.shape.radius;
}
