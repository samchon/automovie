import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeScenicStandard } from "../../models/props/equipment/AutoMovieArchetypeScenicStandard";
import { touching } from "../contact-surfaces/touching";
import { sheetOf } from "../yielding-parts/sheetOf";

/**
 * A staff on its foot with a square panel hung from a crossbar, or a round one,
 * mounted ahead of it. The head's back lies on the staff's front. A banner whose
 * cloth was measured hangs limp from its seam along the crossbar.
 */
export function declareScenicStandard(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeScenicStandard.Dimension>,
  params: Pick<AutoMovieArchetypeScenicStandard.IParams, "id" | "location" | "kind"> &
    Pick<AutoMovieArchetypeScenicStandard.IBannerParams, "sheet">,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeScenicStandard.Affordance,
  AutoMovieArchetypeScenicStandard.Dimension
> {
  const length = { dimension: "length" } as const;
  const shaftDiameter = { dimension: "shaftDiameter" } as const;
  const headSpan = { dimension: "headSpan" } as const;
  const faceDepth = { dimension: "faceDepth" } as const;
  const mass = { dimension: "mass" } as const;
  const banner = params.kind === "banner";
  const radius = { operator: "*", left: 0.5, right: shaftDiameter } as const;
  const drop = { operator: "*", left: -1, right: radius } as const;
  const half = { operator: "*", left: 0.5, right: headSpan } as const;
  const center = { operator: "-", left: drop, right: half } as const;
  const clear = {
    operator: "-",
    left: { operator: "-", left: length, right: radius },
    right: headSpan,
  } as const;
  const front = { part: "shaft", align: { y: "max", z: "max" } } as const;
  return {
    type: "model", id: params.id ?? "scenicStandard", location: params.location,
    name: banner ? "scenic banner" : "scenic roundel",
    draw,
    parts: [
      { id: "shaft", shape: { type: "cylinder", radius, height: length } },
      ...(banner
        ? ([
            {
              id: "crossbar",
              shape: {
                type: "strut",
                radius,
                from: {
                  part: "shaft",
                  align: { y: "max" },
                  offset: { x: { operator: "*", left: -1, right: half }, y: drop },
                },
                to: {
                  part: "shaft",
                  align: { y: "max" },
                  offset: { x: half, y: drop },
                },
              },
            },
            {
              id: "panel",
              color: "#885149",
              shape: {
                type: "box",
                width: headSpan,
                height: headSpan,
                depth: faceDepth,
              },
              ...sheetOf(params.sheet, "y", ["seam"]),
            },
          ] as const)
        : ([
            {
              id: "panel",
              color: "#a77649",
              shape: {
                type: "strut",
                radius: half,
                from: { ...front, offset: { y: center } },
                to: {
                  ...front,
                  offset: { y: center, z: faceDepth },
                },
              },
            },
          ] as const)),
    ],
    connections: [
      { parent: { part: null }, child: { part: "shaft", align: { y: "min" } } },
      ...(banner
        ? ([
            {
              parent: { ...front, offset: { y: drop } },
              child: { part: "panel", align: { y: "max", z: "min" } },
            },
          ] as const)
        : []),
    ],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "shaft",
          align: { y: "min" },
          offset: { y: { operator: "*", left: 0.5, right: clear } },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: shaftDiameter,
        length: clear,
      },
      ...(banner
        ? ([
            {
              id: "seam",
              kind: "surface",
              at: {
                part: "panel",
                align: { y: "max", z: "min" },
                facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
              },
              width: headSpan,
              depth: shaftDiameter,
            },
          ] as const)
        : []),
      {
        id: "face",
        kind: "surface",
        at: {
          part: "panel",
          align: banner ? { z: "max" } : { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width: headSpan,
        depth: headSpan,
      },
    ]),
    physics: { mass, material: "wood" },
  };
}
