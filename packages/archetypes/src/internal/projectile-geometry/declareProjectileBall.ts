import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";
import { PROJECTILE_DRAG_AREA } from "../stage-prop-geometry/PROJECTILE_DRAG_AREA";
import { PROJECTILE_FLIGHT } from "../stage-prop-geometry/PROJECTILE_FLIGHT";
import { PROJECTILE_FUZE } from "../stage-prop-geometry/PROJECTILE_FUZE";
import { STAGE_TOKEN_NAMES } from "../stage-prop-geometry/STAGE_TOKEN_NAMES";

/**
 * A ball, a round shot, a throwing stone or a grenade: a sphere on the floor,
 * with a fuze on a grenade's top. A stone is as wide as its mass makes it at its
 * specific gravity, water being 1000 kg per cubic metre.
 */
export function declareProjectileBall(
  kind: "ball" | "roundShot" | "grenade" | "stone",
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeProjectile.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeProjectile.Affordance,
  AutoMovieArchetypeProjectile.Dimension
> {
  const { length, gravity, mass, ...drawn } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeProjectile.Dimension, number>
  >;
  const stone: boolean = kind === "stone";
  const diameter: number = stone
    ? AutoMovieCoreModelCompiler.derive(
        {
          terms: [
            {
              factor: Math.cbrt(6 / (Math.PI * 1000)),
              powers: { mass: 1 / 3, gravity: -1 / 3 },
            },
          ],
        },
        { mass, gravity },
      )
    : drawn.diameter;
  // The fuze stands on the sphere and takes the rest of the grenade's length.
  const fuze =
    kind === "grenade"
      ? {
          radius: AutoMovieCoreModelCompiler.derive(
            { terms: [{ factor: PROJECTILE_FUZE, powers: { diameter: 1 } }] },
            { diameter },
          ),
          height: AutoMovieCoreModelCompiler.derive(
            {
              terms: [
                { factor: 1, powers: { length: 1 } },
                { factor: -1, powers: { diameter: 1 } },
              ],
            },
            { length, diameter },
          ),
        }
      : null;
  const surface = { surface: stone ? "stone" : "steel" } as const;
  const radius: number = 0.5 * diameter;
  return {
    id,
    name: STAGE_TOKEN_NAMES[kind],
    dimensions,
    derived: { diameter },
    parts: [
      ...(fuze === null
        ? []
        : ([
            {
              id: "fuze",
              color: "#3f4a3a",
              shape: { type: "cylinder", ...fuze },
            },
          ] as const)),
      {
        id: kind,
        color: stone ? "#8a8580" : "#6f6f72",
        ...(kind === "ball" ? {} : surface),
        shape: { type: "sphere", radius },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: kind, align: { y: "min" } } },
      ...(kind === "grenade"
        ? ([
            {
              parent: { part: kind, align: { y: "max" } },
              child: { part: "fuze", align: { y: "min" } },
            },
          ] as const)
        : []),
    ],
    sites: [
      {
        id: "body",
        kind: "handle",
        symmetry: "round",
        at: {
          part: kind,
          facing: {
            out: { x: -1, y: 0, z: 0 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
        grip: (
          {
            ball: "precision",
            roundShot: "two-hand",
            grenade: "power",
            stone: "power",
          } as const
        )[kind],
        aperture: diameter,
      },
    ],
    physics: {
      mass,
      material: (
        {
          ball: "lead",
          roundShot: "iron",
          grenade: "composite",
          stone: "stone",
        } as const
      )[kind],
      acoustic: "metal",
      ...(kind === "ball"
        ? {}
        : { rests: surface.surface, restitution: PROJECTILE_FLIGHT.ground }),
      drag: {
        coefficient: PROJECTILE_FLIGHT.sphere,
        area: AutoMovieCoreModelCompiler.derive(PROJECTILE_DRAG_AREA, {
          diameter,
        }),
      },
    },
  };
}
