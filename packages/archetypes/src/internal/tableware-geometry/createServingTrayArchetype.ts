import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeServingTray } from "../../models/props/household/AutoMovieArchetypeServingTray";
import type { AutoMovieArchetypeTray } from "../../models/props/household/AutoMovieArchetypeTray";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { TRAY_MODELS } from "./TRAY_MODELS";
import { declareTrayWell } from "./declareTrayWell";
import { drawTray } from "./drawTray";

const ENDS = [
  { id: "leftGrip", wall: "wallLeft", out: 1 },
  { id: "rightGrip", wall: "wallRight", out: -1 },
] as const;

/**
 * A low serving tray hooked by its end walls or carried on a flat hand, with a
 * place for a glass on its floor.
 */
export function createServingTrayArchetype(
  params: Omit<AutoMovieArchetypeTray.IParams, "kind">,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeServingTray.Affordance,
  AutoMovieArchetypeTray.Dimension
> {
  const well = declareTrayWell<AutoMovieArchetypeTray.Dimension>(
    params.color ?? "#6b4a2f",
  );
  const depth = { dimension: "depth" } as const;
  const wall = { dimension: "wall" } as const;
  const mass = { dimension: "mass" } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "tray",
    name: "tray",
    draw: drawTray(params, TRAY_MODELS.tray, {}, seed),
    parts: well.parts,
    connections: well.connections,
    sites: touching([
      well.inside,
      ...ENDS.map((end) => ({
        id: end.id,
        symmetry: "none" as const,
        at: {
          part: end.wall,
          facing: {
            out: { x: end.out, y: 0, z: 0 },
            along: { x: 0, y: 0, z: 1 },
          },
        },
        aperture: wall,
        length: depth,
      })),
      {
        id: "push",
        symmetry: "none",
        at: {
          part: "floor",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: wall,
        length: depth,
      },
      {
        id: "rest",
        at: { part: "floor", align: { y: "max" } },
      },
    ]),
    rig: {
      symmetries: sidesAlike([
        ["leftGrip", "rightGrip"],
      ]),
    },
    physics: {
      mass,
      material: params.material ?? "composite",
      // A stated matter brings its own sound.
      ...(params.material === undefined ? { acoustic: "plastic" as const } : {}),
    },
  };
}
