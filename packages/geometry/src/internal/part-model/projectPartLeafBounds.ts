import type {
  IAutoMovieModelProducts,
  IAutoMoviePartLeaf,
  IAutoMovieVector3,
} from "@automovie/interface";

import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import type { IModelForm } from "../model-form/IModelForm";
import { restExtent } from "../model-runtime/restExtent";

/**
 * Put a leaf port or site at a place of the leaf's bounds, in leaf coordinates.
 *
 * The bounds are those of the shape, which a leaf that is only drawn has too.
 *
 * @param origin Offset from that place. On an axis without a place it counts from the leaf's origin.
 */
export function projectPartLeafBounds(
  { align }: IAutoMoviePartLeaf.IBounds,
  origin: IAutoMovieVector3,
  forms: readonly Pick<IModelForm, "geometry" | "frame">[],
): IAutoMovieVector3 {
  if (forms.length === 0)
    throw new RangeError("A bounds projection requires a resolved shape on the leaf.");
  const { min, max }: IAutoMovieModelProducts.IExtent = restExtent(
    forms.map(({ geometry, frame }) => ({ geometry, transform: frame })),
  );
  const place = (axis: "x" | "y" | "z"): number => {
    const chosen = align[axis];
    if (chosen === undefined) return origin[axis];
    const at: number = chosen === "center" ? min[axis] / 2 + max[axis] / 2
      : chosen === "min" ? min[axis] : max[axis];
    const placed: number = at + origin[axis];
    if (overflowsBinary64(placed))
      throw new RangeError(`The leaf has no finite bounds along ${axis}.`);
    return placed;
  };
  return { x: place("x"), y: place("y"), z: place("z") };
}
