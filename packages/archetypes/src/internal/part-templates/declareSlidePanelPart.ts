import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePanel } from "../../models/architecture/building/AutoMovieArchetypePanel";
import { AutoMovieArchetypeContact as Contact } from "../../primitives/AutoMovieArchetypeContact";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { scaled } from "../authored-measures/scaled";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { PART_FRAMES } from "./PART_FRAMES";
import { asPartUse } from "./asPartUse";
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";

/**
 * Declare a sliding panel or gate along a fixed horizontal installation rail.
 */
export function declareSlidePanelPart(
  params: AutoMovieArchetypePanel.ISlideParams = {},
): IAutoMoviePartAssembly {
  const openingWidth = params.openingWidth ?? 1.0;
  const openingHeight = params.openingHeight ?? 2.1;
  const thickness = params.thickness ?? 0.044;
  const travel = params.travel ?? openingWidth;
  const material: string = params.material ?? "wood";

  const railFrame = A.frame(
    {
      mount: partPort([0, 0, 0], "base"),
      track: partPort(
        [0, scaled(0.5, openingHeight), 0],
        "support",
        PART_FRAMES.Y_TO_POS_X_ROLL,
      ),
    },
    {
      passage: {
        frame: partFrame([0, 0, 0]),
        surface: {
          type: "rectangle",
          width: openingWidth,
          depth: thickness,
        },
        width: openingWidth,
        height: openingHeight,
      },
    },
  );

  const leafUse =
    params.leaf !== undefined
      ? asPartUse(params.leaf)
      : A.use(
          A.leaf({
            element: {
              shape: {
                type: "box",
                width: openingWidth,
                height: openingHeight,
                depth: thickness,
              },
              material,
              weight: { type: "density", kgPerM3: 600 },
            },
            ports: {
              carrier: partPort(
                [0, 0, 0],
                "base",
                PART_FRAMES.Y_TO_POS_X_ROLL,
              ),
            },
            sites: {
              push: {
                ...Contact.of({
                  frame: partFrame([0, 0, scaled(0.5, thickness)], PART_FRAMES.Y_TO_POS_Z),
                  shape: { type: "pad", width: openingWidth, depth: openingHeight },
                }),
                material,
              },
            },
            drawing: JOINERY_DRESSES.leaf,
          }),
        );

  return A.assemble({
    base: "rail",
    uses: {
      rail: A.use(railFrame),
      leaf: leafUse,
    },
    joins: {
      open: A.slide(
        A.ref("rail", "track"),
        A.ref("leaf", "carrier"),
        [0, travel],
      ),
    },
    ports: {
      mount: A.ref("rail", "mount"),
    },
    sites: {
      push: A.ref("leaf", "push"),
      passage: A.ref("rail", "passage"),
    },
    controls: {
      open: { joint: "open" },
    },
  });
}
