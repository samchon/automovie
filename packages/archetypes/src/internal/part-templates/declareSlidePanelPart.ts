import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePanel } from "../../models/architecture/building/AutoMovieArchetypePanel";
import { AutoMovieArchetypeContact } from "../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeSlides } from "../../templates/mechanisms/AutoMovieArchetypeSlides";
import { scaled } from "../authored-measures/scaled";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { asPartUse } from "./asPartUse";

const IDENTITY = [0, 0, 0, 1] as const;
const Y_TO_POS_X_ROLL = [0, 0, -Math.SQRT1_2, Math.SQRT1_2] as const;
const Y_TO_POS_Z = [Math.SQRT1_2, 0, 0, Math.SQRT1_2] as const;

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

  const railFrame = AutoMovieArchetypePart.frame(
    {
      mount: { frame: { xyz: [0, 0, 0], xyzw: IDENTITY }, accepts: "base" },
      track: {
        frame: { xyz: [0, scaled(0.5, openingHeight), 0], xyzw: Y_TO_POS_X_ROLL },
        accepts: "support",
      },
    },
    {
      passage: {
        frame: { xyz: [0, 0, 0], xyzw: IDENTITY },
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
      : AutoMovieArchetypePart.use(
          AutoMovieArchetypePart.leaf({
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
              carrier: {
                frame: { xyz: [0, 0, 0], xyzw: Y_TO_POS_X_ROLL },
                accepts: "base",
              },
            },
            sites: {
              push: {
                ...AutoMovieArchetypeContact.of({
                  frame: {
                    xyz: [0, 0, scaled(0.5, thickness)],
                    xyzw: Y_TO_POS_Z,
                  },
                  shape: { type: "pad", width: openingWidth, depth: openingHeight },
                }),
                material,
              },
            },
            drawing: JOINERY_DRESSES.leaf,
          }),
        );

  return AutoMovieArchetypeSlides.part({
    base: "rail",
    body: railFrame,
    slides: {
      leaf: {
        part: leafUse,
        at: AutoMovieArchetypePart.ref("rail", "track"),
        demand: { mount: "carrier" },
        travel: [0, travel],
        joinName: "open",
        publish: { sites: { push: "push" } },
      },
    },
    publish: {
      ports: { mount: AutoMovieArchetypePart.ref("rail", "mount") },
      sites: { passage: AutoMovieArchetypePart.ref("rail", "passage") },
    },
  });
}
