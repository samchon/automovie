import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelPlaceSurface,
  IAutoMovieModelSite,
  IAutoMovieTransform,
} from "@automovie/interface";

import { circleCorners } from "../affordance-admission/circleCorners";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { modelPartForms } from "./modelPartForms";
import { modelPartName } from "./modelPartName";
import type { placeModel } from "./placeModel";
import { siteFacing } from "./siteFacing";
import { siteRadius } from "./siteRadius";
import { siteSize } from "./siteSize";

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
  if (
    stated.type === "point" ||
    stated.type === "line" ||
    stated.type === "patch"
  )
    return stated;
  const laid = stated.frame && { frame: stated.frame };
  const own: IAutoMovieTransform = stated.frame === undefined
    ? frame
    : compose(frame, {
        ...identity(),
        translation: stated.frame.position,
        rotation: stated.frame.rotation,
      });
  switch (stated.type) {
    case "span": {
      const half: number = siteSize(layout, stated.length, "x", own) / 2;
      return {
        ...laid,
        type: "line",
        points: [
          { x: 0 - half, y: 0, z: 0 },
          { x: half, y: 0, z: 0 },
        ],
        closed: false,
        radius: stated.radius === undefined
          ? 0
          : siteRadius(layout, stated.radius, own),
      };
    }
    case "rectangle": {
      const x: number = siteSize(layout, stated.width, "x", own) / 2;
      const z: number = siteSize(layout, stated.depth, "z", own) / 2;
      return {
        ...laid,
        type: "patch",
        outline: [
          { x: 0 - x, z: 0 - z },
          { x, z: 0 - z },
          { x, z },
          { x: 0 - x, z },
        ],
      };
    }
    case "round": {
      const outline = circleCorners(siteRadius(layout, stated.radius, own));
      return stated.thickness === undefined
        ? { ...laid, type: "patch", outline }
        : {
            ...laid,
            type: "line",
            points: outline.map(({ x, z }) => ({ x, y: 0, z })),
            closed: true,
            radius: siteSize(layout, stated.thickness, "z", own) / 2,
          };
    }
  }
}
