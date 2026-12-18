import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelSite } from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeServingTray } from "../../models/props/household/AutoMovieArchetypeServingTray";
import type { AutoMovieArchetypeTray } from "../../models/props/household/AutoMovieArchetypeTray";
import { TRAY_WALL } from "./TRAY_WALL";
import { declareTrayWell } from "./declareTrayWell";
import { drawTray } from "./drawTray";

const ENDS = [
  { id: "leftHandle", wall: "wallLeft", out: 1 },
  { id: "rightHandle", wall: "wallRight", out: -1 },
] as const;

/**
 * A low serving tray hooked by its end walls or carried on a flat hand, with a
 * glass on its floor.
 */
export function createServingTrayArchetype(
  params: Omit<AutoMovieArchetypeTray.IParams, "kind"> = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeServingTray.Affordance,
  AutoMovieArchetypeServingTray.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawTray("tray", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { width, depth, height, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeServingTray.Dimension, number>
  >;
  const well = declareTrayWell(width, depth, height, "#6b4a2f");
  const half: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { depth: 1 } }] },
    { depth },
  );
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "tray",
    dimensions: dimensions.value,
    parts: well.parts,
    connections: well.connections,
    sites: [
      well.inside,
      ...ENDS.map(
        (
          end,
        ): IAutoMovieModelSite<AutoMovieArchetypeServingTray.Affordance> => ({
          id: end.id,
          kind: "handle",
          symmetry: "none",
          at: {
            part: end.wall,
            facing: {
              out: { x: end.out, y: 0, z: 0 },
              along: { x: 0, y: 0, z: 1 },
            },
          },
          grip: "hook",
          aperture: TRAY_WALL,
          length: half,
        }),
      ),
      {
        id: "palm",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "floor",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "hook",
        aperture: TRAY_WALL,
        length: half,
      },
      {
        id: "rest",
        kind: "socket",
        at: { part: "floor", align: { y: "max" } },
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  });
}
