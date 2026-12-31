import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeFloorCushion } from "../../models/furniture/AutoMovieArchetypeFloorCushion";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sitting } from "../contact-surfaces/sitting";
import { touching } from "../contact-surfaces/touching";
import { FLOOR_CUSHION_BUILD } from "./FLOOR_CUSHION_BUILD";
import { FLOOR_CUSHION_COLORS } from "./FLOOR_CUSHION_COLORS";
import { carryHandle } from "./carryHandle";
import { drawFloorCushion } from "./drawFloorCushion";

/** A round stuffed pouf with rounded rims and a carry handle. */
export function createPoufArchetype(
  params: AutoMovieArchetypeFloorCushion.IPoufParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFloorCushion.Affordance,
  Dimension
> {
  const height = { dimension: "height" } as const;
  const edgeRadius = { dimension: "edgeRadius" } as const;
  const radius = scaled<Dimension>(0.5, { dimension: "diameter" });
  const flat = difference<Dimension>(radius, edgeRadius);
  const round = { radius: edgeRadius, segments: 6 } as const;
  const colors = { ...FLOOR_CUSHION_COLORS.pouf, ...params.colors };
  const { handleFree } = { ...FLOOR_CUSHION_BUILD, ...params.build };
  const handle = carryHandle(colors.handle, handleFree);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "floorCushion",
    name: "pouf",
    draw: drawFloorCushion(params, seed),
    parts: [
      {
        id: "body",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: radius, round },
            { y: height, outer: radius, round },
          ],
        },
        color: colors.cover,
        ...(params.squeeze === undefined ? {} : { yields: params.squeeze }),
      },
      handle.part,
    ],
    stands: true,
    sites: touching([
      sitting({
        id: "seat",
        at: {
          part: "body",
          axes: "model",
          offset: { y: height, z: flat },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: scaled(2, flat),
        depth: scaled(2, flat),
      }),
      handle.site,
    ]),
    physics: { mass: { dimension: "mass" }, material: "fabric" },
  };
}

type Dimension = AutoMovieArchetypeFloorCushion.Dimension;
