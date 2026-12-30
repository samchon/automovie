import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { AutoMovieArchetypePanel } from "../../models/architecture/building/AutoMovieArchetypePanel";
import { AutoMovieArchetypeContact as Contact } from "../../primitives/AutoMovieArchetypeContact";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { PART_FRAMES } from "./PART_FRAMES";
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";

/**
 * Declare a replaceable solid door or panel leaf with hinge port, coaxial guide port and push sites.
 */
export function declarePanelLeafPart(
  params: AutoMovieArchetypePanel.ILeafParams = {},
): IAutoMoviePartLeaf {
  const width = params.width ?? 0.9;
  const height = params.height ?? 2.1;
  const thickness = params.thickness ?? 0.044;
  const hingeSide: "left" | "right" = params.hingeSide ?? "left";
  const material: string = params.material ?? "wood";
  const weight = params.weight ?? { type: "density" as const, kgPerM3: 600 };

  const halfWidth = scaled(0.5, width);
  const halfThickness = scaled(0.5, thickness);
  const negHalfThickness = scaled(-0.5, thickness);
  const edgeSpan = difference(halfWidth, halfThickness);
  // Looking along `+Z`, `+X` is the model's own left and `-X` is right.
  const hingeX = hingeSide === "left" ? edgeSpan : scaled(-1, edgeSpan);
  const axis = hingeSide === "left" ? PART_FRAMES.IDENTITY : PART_FRAMES.Y_TO_NEG_Y;
  const lowerY = scaled(-0.3, height);
  const upperY = scaled(0.3, height);

  return A.leaf({
    element: {
      shape: { type: "box", width, height, depth: thickness },
      material,
      weight,
    },
    ports: {
      hinge: partPort([hingeX, lowerY, 0], "base", axis),
      guide: partPort([hingeX, upperY, 0], "both", axis),
    },
    sites: {
      push: {
        ...Contact.of({ frame: partFrame([0, 0, halfThickness], PART_FRAMES.Y_TO_POS_Z), shape: { type: "pad", width, depth: height } }),
        material,
      },
      backPush: {
        ...Contact.of({ frame: partFrame([0, 0, negHalfThickness], PART_FRAMES.Y_TO_NEG_Z), shape: { type: "pad", width, depth: height } }),
        material,
      },
    },
    drawing: params.drawing ?? JOINERY_DRESSES.leaf,
  });
}
