import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePanel } from "../../models/architecture/building/AutoMovieArchetypePanel";
import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeLeaves } from "../../templates/mechanisms/AutoMovieArchetypeLeaves";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { asPartUse } from "./asPartUse";

const IDENTITY = [0, 0, 0, 1] as const;
const Y_TO_NEG_Y = [1, 0, 0, 0] as const;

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
  const axis = hingeSide === "left" ? IDENTITY : Y_TO_NEG_Y;
  const leafCenterY = sum(bottomGap, scaled(0.5, leafHeight));
  const jambY = difference(leafCenterY, scaled(0.3, leafHeight));
  const guideY = sum(leafCenterY, scaled(0.3, leafHeight));

  const frameUse =
    params.frame !== undefined
      ? asPartUse(params.frame)
      : AutoMovieArchetypePart.use(
          AutoMovieArchetypePart.frame(
            {
              mount: { frame: { xyz: [0, 0, 0], xyzw: IDENTITY }, accepts: "base" },
              jamb: {
                frame: { xyz: [jambX, jambY, 0], xyzw: axis },
                accepts: "support",
              },
              guide: {
                frame: { xyz: [jambX, guideY, 0], xyzw: axis },
                accepts: "both",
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
          ),
        );

  const leafUse =
    params.leaf !== undefined
      ? asPartUse(params.leaf)
      : AutoMovieArchetypePart.use(
          leaf({
            width: openingWidth,
            height: leafHeight,
            thickness,
            hingeSide,
          }),
        );

  const guideGap = params.guideGap === undefined ? 0.001 : params.guideGap;

  const pivot = AutoMovieArchetypeLeaves.part({
    base: "frame", body: frameUse,
    leaves: {
      leaf: {
        part: leafUse, at: AutoMovieArchetypePart.ref("frame", "jamb"), joinName: "swing",
        joinPort: "hinge",
        demand: { mount: leafUse.slot?.demand?.mount ?? "hinge" },
        swing: range,
        ...(guideGap === null
          ? {}
          : {
              guide: {
                on: AutoMovieArchetypePart.ref("frame", "guide"),
                port: "guide",
                gap: guideGap,
              },
            }),
      },
    },
    publish: {
      ports: {
        mount: AutoMovieArchetypePart.ref("frame", "mount"),
      },
      sites: {
        push: AutoMovieArchetypePart.ref("leaf", "push"),
        passage: AutoMovieArchetypePart.ref("frame", "passage"),
      },
    },
  });
  return {
    ...pivot,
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
