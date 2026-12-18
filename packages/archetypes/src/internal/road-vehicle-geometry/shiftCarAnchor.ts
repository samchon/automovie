import type {
  IAutoMovieModelAnchor,
  IAutoMovieVector3,
} from "@automovie/interface";

import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";

/** The anchor moved on by more metres along each axis, after its own offset. */
export function shiftCarAnchor(
  anchor: IAutoMovieModelAnchor,
  offset: Readonly<Partial<IAutoMovieVector3>>,
): IAutoMovieModelAnchor {
  const { x = 0, y = 0, z = 0 } = anchor.offset ?? {};
  return {
    ...anchor,
    offset: {
      x: sumArchetypeTerms([1, x], [1, offset.x ?? 0]),
      y: sumArchetypeTerms([1, y], [1, offset.y ?? 0]),
      z: sumArchetypeTerms([1, z], [1, offset.z ?? 0]),
    },
  };
}
