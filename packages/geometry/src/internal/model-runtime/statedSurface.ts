import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelPlaceSurface,
  IAutoMovieModelSite,
  IAutoMovieTransform,
} from "@automovie/interface";

import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { modelPartForms } from "./modelPartForms";
import { modelPartName } from "./modelPartName";
import type { placeModel } from "./placeModel";
import { siteFacing } from "./siteFacing";
import { siteRadius } from "./siteRadius";
import { siteSize } from "./siteSize";
import { sizedSurface } from "./sizedSurface";

/**
 * The surface that a site or a joint states, with its sizes as numbers.
 *
 * @param at Where the contact is anchored, whose part has the faces that look one way.
 * @param frame The frame of the contact in the model.
 */
export function statedSurface(
  stated: IAutoMovieModelSite.Surface,
  at: IAutoMovieModelAnchor,
  frame: IAutoMovieTransform,
  layout: ReturnType<typeof placeModel>,
): IAutoMovieModelPlaceSurface {
  if (stated.type === "facing") {
    const part: string | null = modelPartName(at.part);
    const carrier = part === null ? undefined : layout.placed.get(part);
    if (!carrier || !at.part)
      throw new RangeError("Faces that look one way need the part that has them");
    return siteFacing(
      stated,
      frame,
      carrier.frame,
      modelPartForms(carrier, at.part),
    );
  }
  const own: IAutoMovieTransform = stated.frame === undefined
    ? frame
    : compose(frame, {
        ...identity(),
        translation: stated.frame.position,
        rotation: stated.frame.rotation,
      });
  return sizedSurface(
    stated,
    (size, axis) => siteSize(layout, size, axis, own),
    (size) => siteRadius(layout, size, own),
  );
}
