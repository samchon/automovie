import type { IAutoMovieModelDeclaration, IAutoMovieModelElement, IAutoMovieVector3 } from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "../detail-forms/IDetailForm";

/** The sizes of a part that `bevelledBlock` declared, and undefined for any other. */
export function blockCell<D extends string>(
  { shape }: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>,
): IDetailForm.ICell<D> | undefined {
  if (shape.type !== "loft" || shape.outer.length !== 4) return undefined;
  const [, wide, , top] = shape.outer as readonly (readonly IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, D>[])[];
  // The corners of chamferedSection: the third lies farthest along X and the fifth along Z.
  return { size: { x: scaled(2, wide![2]!.x), y: scaled(2, top![0]!.y), z: scaled(2, wide![4]!.z) } };
}
