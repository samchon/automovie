import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeScenicStandard } from "../../props/equipment/AutoMovieArchetypeScenicStandard";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";

/**
 * A staff on its foot with a square panel hung from a crossbar, or a round one,
 * mounted ahead of it. The head's back lies on the staff's front.
 */
export function declareScenicStandard(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeScenicStandard.Dimension,
    { kind: AutoMovieArchetypeScenicStandard.Kind }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeScenicStandard.Affordance,
  AutoMovieArchetypeScenicStandard.Dimension
> {
  const { length, shaftDiameter, headSpan, faceDepth, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeScenicStandard.Dimension, number>
    >;
  const banner: boolean = dimensions.choices.kind === "banner";
  // The head's top lies one shaft radius below the staff's.
  const radius: number = sumArchetypeTerms([0.5, shaftDiameter]);
  const drop: number = sumArchetypeTerms([-1, radius]);
  const half: number = sumArchetypeTerms([0.5, headSpan]);
  const center: number = banner ? drop : sumArchetypeTerms([1, drop], [-1, half]);
  const clear: number = sumArchetypeTerms([1, length], [1, drop], [-1, headSpan]);
  const front = { part: "shaft", align: { y: "max", z: "max" } } as const;
  return {
    id,
    name: banner ? "scenic banner" : "scenic roundel",
    dimensions,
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
                  offset: { x: sumArchetypeTerms([-1, half]), y: drop },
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
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "shaft",
          align: { y: "min" },
          offset: { y: sumArchetypeTerms([0.5, clear]) },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: shaftDiameter,
        length: clear,
      },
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
    ],
    physics: { mass, material: "wood" },
  };
}
