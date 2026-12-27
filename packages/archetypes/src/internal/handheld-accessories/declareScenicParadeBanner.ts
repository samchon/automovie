import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeScenicParadeBanner } from "../../models/props/equipment/AutoMovieArchetypeScenicParadeBanner";
import { touching } from "../contact-surfaces/touching";
import { sheetOf } from "../yielding-parts/sheetOf";
import { SCENIC_PARADE_BANNER_COLORS } from "./SCENIC_PARADE_BANNER_COLORS";
import type { ScenicParadeBannerAffordance } from "./ScenicParadeBannerAffordance";
import type { ScenicParadeBannerDimension } from "./ScenicParadeBannerDimension";

/**
 * A panel between two upright poles, one centred on each of its sides. A
 * measured cloth hangs limp between its two seams, so its right pole comes
 * nearer to the left one while the cloth sags. A stiff panel keeps the poles
 * its width apart.
 */
export function declareScenicParadeBanner(
  draw: IAutoMovieModelDraw<ScenicParadeBannerDimension>,
  params: Pick<AutoMovieArchetypeScenicParadeBanner.IParams, "id" | "location" | "sheet" | "colors">,
): IAutoMovieModelDeclaration<
  ScenicParadeBannerAffordance,
  ScenicParadeBannerDimension
> {
  const { panel, poles: wood } = {
    ...SCENIC_PARADE_BANNER_COLORS,
    poles: undefined,
    ...params.colors,
  };
  const width = { dimension: "width" } as const;
  const panelHeight = { dimension: "panelHeight" } as const;
  const depth = { dimension: "depth" } as const;
  const poleHeight = { dimension: "poleHeight" } as const;
  const poleDiameter = { dimension: "poleDiameter" } as const;
  const mass = { dimension: "mass" } as const;
  const bare = { operator: "-", left: poleHeight, right: panelHeight } as const;
  const radius = { operator: "*", left: 0.5, right: poleDiameter } as const;
  const center = { operator: "*", left: 0.5, right: bare } as const;
  const limp = params.sheet !== undefined;
  const poles = [
    {
      id: "leftPole",
      grip: "leftGrip",
      seam: "leftSeam",
      side: "min",
      rides: null,
    },
    {
      id: "rightPole",
      grip: "rightGrip",
      seam: "rightSeam",
      side: "max",
      rides: limp ? "poleGap" : null,
    },
  ] as const;
  return {
    type: "model", id: params.id ?? "scenicParadeBanner", location: params.location,
    name: "scenic parade banner",
    draw,
    parts: [
      {
        id: "panel",
        color: panel,
        shape: { type: "box", width, height: panelHeight, depth },
        ...sheetOf(params.sheet, "x", poles.map(({ seam }) => seam)),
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
            ...(wood === undefined ? {} : { color: wood }),
          }) as const,
      ),
    ],
    connections: [
      {
        // The back of the panel rests against both poles at their front tangent.
        parent: { part: null, offset: { y: poleHeight, z: radius } },
        child: { part: "panel", align: { y: "max", z: "min" } },
      },
      ...poles.map(
        ({ id: pole, side }) =>
          ({
            parent: { part: "panel", align: { x: side, y: "max", z: "min" } },
            child: { part: pole, align: { y: "max", z: "max" } },
          }) as const,
      ),
    ],
    joints: limp
      ? [
          {
            id: "poleGap",
            kind: "slider",
            at: {
              part: "rightPole",
              align: { y: "min" },
              facing: {
                out: { x: 0, y: 0, z: 1 },
                along: { x: -1, y: 0, z: 0 },
              },
            },
            // Until the poles touch.
            travel: { operator: "-", left: width, right: poleDiameter },
            carries: ["rightPole"],
            rides: null,
          },
        ]
      : [],
    sites: touching([
      ...poles.map(
        ({ id: pole, grip, rides }) =>
          ({
            id: grip,
            ...(rides === null ? {} : { rides }),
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
            aperture: poleDiameter,
            length: bare,
          }) as const,
      ),
      ...poles.map(
        ({ seam, side, rides }) =>
          ({
            id: seam,
            ...(rides === null ? {} : { rides }),
            at: {
              part: "panel",
              align: { x: side, z: "min" },
              facing: {
                out: { x: 0, y: 0, z: -1 },
                along: { x: 1, y: 0, z: 0 },
              },
            },
            width: poleDiameter,
            depth: panelHeight,
          }) as const,
      ),
      {
        id: "face",
        at: {
          part: "panel",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width,
        depth: panelHeight,
      },
    ]),
    physics: { mass, material: "wood" },
  };
}
