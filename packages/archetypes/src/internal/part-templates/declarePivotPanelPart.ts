import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePanel } from "../../models/architecture/building/AutoMovieArchetypePanel";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { AutoMovieArchetypeLeaves as Leaves } from "../../templates/AutoMovieArchetypeLeaves";
import { PART_FRAMES } from "./PART_FRAMES";
import { asPartUse } from "./asPartUse";
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";

/**
 * Declare a single pivoting panel over an installation frame with optional coaxial guide and return spring.
 */
export function declarePivotPanelPart(
  leaf: typeof AutoMovieArchetypePanel.leaf,
  params: AutoMovieArchetypePanel.IPivotParams = {},
): IAutoMoviePartAssembly {
  const openingWidth = params.openingWidth ?? 0.9;
  const openingHeight = params.openingHeight ?? 2.1;
  const bottomGap = params.bottomGap ?? 0.01;
  const thickness = params.thickness ?? 0.044;
  const hingeSide: "left" | "right" = params.hingeSide ?? "left";
  const range = params.range ?? ([0, 110] as const);

  const leafHeight = difference(openingHeight, bottomGap);
  const halfWidth = scaled(0.5, openingWidth);
  const halfThickness = scaled(0.5, thickness);
  const edgeSpan = difference(halfWidth, halfThickness);
  const jambX = hingeSide === "left" ? edgeSpan : scaled(-1, edgeSpan);
  const axis = hingeSide === "left" ? PART_FRAMES.IDENTITY : PART_FRAMES.Y_TO_NEG_Y;
  const leafCenterY = sum(bottomGap, scaled(0.5, leafHeight));
  const jambY = difference(leafCenterY, scaled(0.3, leafHeight));
  const guideY = sum(leafCenterY, scaled(0.3, leafHeight));

  const frameUse =
    params.frame !== undefined
      ? asPartUse(params.frame)
      : A.use(
          A.frame(
            {
              mount: partPort([0, 0, 0], "base"),
              jamb: partPort([jambX, jambY, 0], "support", axis),
              guide: partPort([jambX, guideY, 0], "both", axis),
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
          ),
        );

  const leafUse =
    params.leaf !== undefined
      ? asPartUse(params.leaf)
      : A.use(
          leaf({
            width: openingWidth,
            height: leafHeight,
            thickness,
            hingeSide,
          }),
        );

  const guideGap = params.guideGap === undefined ? 0.001 : params.guideGap;

  const pivot = Leaves.part({
    base: "frame", body: frameUse,
    leaves: {
      leaf: {
        part: leafUse, at: A.ref("frame", "jamb"), joinName: "swing",
        joinPort: "hinge",
        demand: { mount: leafUse.slot?.demand?.mount ?? "hinge" },
        swing: range,
      },
    },
  });
  return {
    ...pivot,
    ...(guideGap !== null
      ? {
          guides: [
            {
              a: A.ref("frame", "guide"),
              b: A.ref("leaf", "guide"),
              gap: guideGap,
            },
          ],
        }
      : {}),
    ports: {
      mount: A.ref("frame", "mount"),
    },
    sites: {
      push: A.ref("leaf", "push"),
      passage: A.ref("frame", "passage"),
    },
    ...(params.spring !== undefined
      ? {
          rig: {
            coordinates: [
              {
                coordinate: { of: "swing" },
                stiffness: params.spring.stiffness,
                damping: params.spring.damping,
                rest: 0,
              },
            ],
            loose: [{ type: "joints", id: "leaf", joints: ["swing"] }],
          },
        }
      : {}),
  };
}
