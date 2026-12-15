import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieModelPart,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { frameEquineStanceArchetype } from "./frameEquineStanceArchetype";
import { heightEquineStanceArchetype } from "./heightEquineStanceArchetype";
import { partEquineStanceArchetype } from "./partEquineStanceArchetype";

/**
 * A limb's terminal endpoint, the far end of its last bar.
 * @param parts The halted model's parts.
 * @param limb The limb.
 * @returns The endpoint, in the parts' space.
 * @throws {Error} For a missing or malformed terminal bar.
 */
export function endpointEquineStanceArchetype(
  parts: readonly IAutoMovieModelPart[],
  limb: AutoMovieArchetypeQuadrupedBody.Limb,
): IAutoMovieVector3 {
  const pastern: IAutoMovieModelPart = partEquineStanceArchetype(
    parts,
    AutoMovieArchetypeQuadrupedBody.BONES[limb][3],
  );
  const frame: IAutoMovieTransform = frameEquineStanceArchetype(pastern);
  return AutoMovieCoreVector3.add(
    frame.translation,
    AutoMovieCoreQuaternion.rotateVector(frame.rotation, {
      x: 0,
      y: heightEquineStanceArchetype(pastern),
      z: 0,
    }),
  );
}
