import type {
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

/**
 * Build an unrotated box from its centre and dimensions in lift-local metres.
 */
export function boxLiftShaftParts(
  id: string,
  material: string | null,
  width: number,
  height: number,
  depth: number,
  center: IAutoMovieVector3,
): IAutoMovieModelPart {
  return {
    id,
    name: null,
    material,
    attachedBone: null,
    transform: AutoMovieArchetypeFrame.upright(center),
    geometry: {
      type: "primitive",
      shape: { type: "box", width, height, depth },
    },
  };
}
