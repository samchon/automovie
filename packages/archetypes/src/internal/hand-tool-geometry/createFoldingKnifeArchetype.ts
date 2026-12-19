import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeFoldingKnife } from "../../models/props/tool/AutoMovieArchetypeFoldingKnife";
import { combine } from "../model-laws/combine";
import { FOLDING_KNIFE_SIZE } from "./FOLDING_KNIFE_SIZE";

/**
 * A folding knife, its handle along `+Z` from the butt and its blade folded
 * back into the handle's slot. The blade opens half a turn about the pivot.
 */
export function createFoldingKnifeArchetype(
  params: AutoMovieArchetypeFoldingKnife.IParams = {},
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeFoldingKnife.Affordance,
  AutoMovieArchetypeFoldingKnife.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeFoldingKnife.Dimension>({
      family: "foldingKnife",
      units: { blade: "m", handle: "m", mass: "kg" },
    });
  if (!dimensions.success) return dimensions;
  const { blade, handle, width, thickness, mass } = FOLDING_KNIFE_SIZE;
  const pivot = {
    part: "handle",
    align: { z: "max" },
    offset: { z: -0.008 },
  } as const;
  return AutoMovieArchetype.compile({
    id: params.id ?? "foldingKnife",
    name: "folding knife",
    dimensions: dimensions.value,
    derived: { blade, handle, mass },
    parts: [
      {
        id: "handle",
        shape: { type: "box", width: thickness, height: width, depth: handle },
        color: "#3b3430",
      },
      {
        id: "blade",
        shape: {
          type: "box",
          width: 0.002,
          height: combine([0.7, width]),
          depth: blade,
        },
        color: "#c9ccd0",
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "handle", align: { z: "min" } },
      },
      { parent: pivot, child: { part: "blade", align: { z: "max" } } },
    ],
    joints: [
      {
        id: "blade",
        kind: "hinge",
        at: {
          ...pivot,
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: 180,
        carries: ["blade"],
      },
      {
        id: "stud",
        kind: "button",
        at: {
          part: "blade",
          align: { y: "max", z: "max" },
          offset: { z: -0.012 },
        },
        carries: [],
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "handle",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: "z" },
        },
        grip: "power",
        aperture: width,
        length: handle,
      },
      {
        id: "point",
        kind: "socket",
        at: { part: "blade", align: { z: "min" } },
      },
    ],
    physics: { mass, material: "steel" },
  });
}
