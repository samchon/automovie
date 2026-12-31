import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { AutoMovieArchetypePanel } from "../../models/architecture/building/AutoMovieArchetypePanel";
import { AutoMovieArchetypeContact } from "../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";

const IDENTITY = [0, 0, 0, 1] as const;
const Y_TO_NEG_Y = [1, 0, 0, 0] as const;
const Y_TO_POS_Z = [Math.SQRT1_2, 0, 0, Math.SQRT1_2] as const;
const Y_TO_NEG_Z = [-Math.SQRT1_2, 0, 0, Math.SQRT1_2] as const;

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
  const axis = hingeSide === "left" ? IDENTITY : Y_TO_NEG_Y;
  const lowerY = scaled(-0.3, height);
  const upperY = scaled(0.3, height);

  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width, height, depth: thickness },
      material,
      weight,
    },
    ports: {
      hinge: { frame: { xyz: [hingeX, lowerY, 0], xyzw: axis }, accepts: "base" },
      guide: { frame: { xyz: [hingeX, upperY, 0], xyzw: axis }, accepts: "both" },
    },
    sites: {
      push: {
        ...AutoMovieArchetypeContact.of({
          frame: { xyz: [0, 0, halfThickness], xyzw: Y_TO_POS_Z },
          shape: { type: "pad", width, depth: height },
        }),
        material,
      },
      backPush: {
        ...AutoMovieArchetypeContact.of({
          frame: { xyz: [0, 0, negHalfThickness], xyzw: Y_TO_NEG_Z },
          shape: { type: "pad", width, depth: height },
        }),
        material,
      },
    },
    drawing: params.drawing ?? JOINERY_DRESSES.leaf,
  });
}
