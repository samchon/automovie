import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCareItem } from "../../props/equipment/AutoMovieArchetypeCareItem";
import type { AutoMovieArchetypeShavingRazor } from "../../props/tool/AutoMovieArchetypeShavingRazor";
import { GROOMING_PROP_DRAW_CARTRIDGE } from "./GROOMING_PROP_DRAW_CARTRIDGE";
import { GROOMING_PROP_DRAW_NAMES } from "./GROOMING_PROP_DRAW_NAMES";
import { drawCareItem } from "./drawCareItem";

/**
 * A razor lying along `+Z` from its butt on a round handle, the cartridge's
 * shaving face up.
 */
export function createShavingRazorArchetype(
  params: Omit<AutoMovieArchetypeShavingRazor.IParams, "model"> &
    Pick<AutoMovieArchetypeCareItem.IParams, "model"> = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeShavingRazor.Affordance,
  AutoMovieArchetypeShavingRazor.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawCareItem("razor", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { length, width, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeShavingRazor.Dimension, number>
  >;
  const cartridge = GROOMING_PROP_DRAW_CARTRIDGE;
  return AutoMovieArchetype.compile({
    id: params.id,
    name: GROOMING_PROP_DRAW_NAMES.razor,
    dimensions: dimensions.value,
    parts: [
      {
        id: "handle",
        shape: {
          type: "strut",
          radius: width / 2,
          from: { part: null, offset: { y: width / 2 } },
          to: {
            part: null,
            offset: { y: width / 2, z: length - cartridge.depth },
          },
        },
        color: "#2c2f33",
      },
      {
        id: "head",
        shape: {
          type: "box",
          width: cartridge.width,
          height: width * 1.6,
          depth: cartridge.depth,
        },
        color: "#b9bcc0",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { z: length } },
        child: { part: "head", align: { y: "min", z: "max" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
        },
        grip: "power",
        aperture: width,
        length: length - cartridge.depth,
      },
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: { part: "head", align: { y: "max" } },
        width: cartridge.width,
        depth: cartridge.depth,
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  });
}
