import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import { combine } from "../model-laws/combine";
import type { ScenicParadeBannerAffordance } from "./ScenicParadeBannerAffordance";
import type { ScenicParadeBannerDimension } from "./ScenicParadeBannerDimension";

/** A panel between two upright poles, one centred on each of its sides. */
export function declareScenicParadeBanner(
  dimensions: IAutoMovieModelDimensions<ScenicParadeBannerDimension, object>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  ScenicParadeBannerAffordance,
  ScenicParadeBannerDimension
> {
  const { width, panelHeight, depth, poleHeight, poleDiameter, mass } =
    dimensions.values as Readonly<Record<ScenicParadeBannerDimension, number>>;
  const bare: number = combine([1, poleHeight], [-1, panelHeight]);
  const radius: number = combine([0.5, poleDiameter]);
  const center: number = combine([0.5, bare]);
  const poles = [
    { id: "leftPole", grip: "leftGrip", side: "min" },
    { id: "rightPole", grip: "rightGrip", side: "max" },
  ] as const;
  return {
    id,
    name: "scenic parade banner",
    dimensions,
    parts: [
      {
        id: "panel",
        color: "#885149",
        shape: { type: "box", width, height: panelHeight, depth },
      },
      ...poles.map(
        ({ id: pole }) =>
          ({
            id: pole,
            shape: {
              type: "cylinder",
              radius,
              height: poleHeight,
            },
          }) as const,
      ),
    ],
    connections: [
      {
        // Raised until the poles that hang from it stand on the floor.
        parent: {
          part: null,
          stands: { part: "leftPole", align: { y: "min" } },
        },
        child: { part: "panel", align: { y: "max" } },
      },
      ...poles.map(
        ({ id: pole, side }) =>
          ({
            parent: { part: "panel", align: { x: side, y: "max" } },
            child: { part: pole, align: { y: "max" } },
          }) as const,
      ),
    ],
    sites: [
      ...poles.map(
        ({ id: pole, grip }) =>
          ({
            id: grip,
            kind: "handle",
            symmetry: "round",
            at: {
              part: pole,
              align: { y: "min" },
              offset: { y: center },
              facing: {
                out: { x: 0, y: 0, z: -1 },
                along: { x: 0, y: 1, z: 0 },
              },
            },
            grip: "power",
            aperture: poleDiameter,
            length: bare,
          }) as const,
      ),
      {
        id: "face",
        kind: "surface",
        at: {
          part: "panel",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width,
        depth: panelHeight,
      },
    ],
    physics: { mass, material: "wood" },
  };
}
