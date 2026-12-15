import type {
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { endEquineBar } from "./endEquineBar";

/**
 * A limb's terminal endpoint in the model's space: the far end of its last
 * bar.
 * @param parts The model's parts.
 * @param limb The limb.
 * @returns The endpoint, model metres.
 * @throws {Error} When the terminal part is not a capsule or cylinder.
 */
export function endpointEquineLunge(
  parts: readonly IAutoMovieModelPart[],
  limb: AutoMovieArchetypeQuadrupedBody.Limb,
): IAutoMovieVector3 {
  const pastern: IAutoMovieModelPart = parts.find(
    (part: IAutoMovieModelPart): boolean =>
      part.id === AutoMovieArchetypeQuadrupedBody.BONES[limb][3],
  )!;
  if (
    pastern.geometry.type !== "primitive" ||
    (pastern.geometry.shape.type !== "capsule" &&
      pastern.geometry.shape.type !== "cylinder")
  )
    throw new Error(`equine part ${pastern.id} is not a capsule or cylinder bar`);
  return endEquineBar(pastern);
}
