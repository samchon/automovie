import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeProjectile } from "../../weapons/AutoMovieArchetypeProjectile";
import { PROJECTILE_FUZE } from "../stage-prop-geometry/PROJECTILE_FUZE";
import { STAGE_TOKEN_NAMES } from "../stage-prop-geometry/STAGE_TOKEN_NAMES";
import { projectileFlight } from "../stage-prop-geometry/projectileFlight";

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
    ? Math.cbrt((6 * mass) / (Math.PI * gravity * 1000))
    : drawn.diameter;
  const surface = { surface: stone ? "stone" : "steel" } as const;
  return {
    id,
    name: STAGE_TOKEN_NAMES[kind],
    dimensions,
    derived: { diameter },
    parts: [
      ...(kind === "grenade"
        ? ([
            {
              id: "fuze",
              color: "#3f4a3a",
              shape: {
                type: "cylinder",
                radius: diameter * PROJECTILE_FUZE,
                height: length - diameter,
              },
            },
          ] as const)
        : []),
      {
        id: kind,
        color: stone ? "#8a8580" : "#6f6f72",
        ...(kind === "ball" ? {} : surface),
        shape: { type: "sphere", radius: diameter / 2 },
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
      ...(kind === "ball" ? {} : { rests: surface.surface }),
      ...projectileFlight(
        kind,
        dimensions.choices.model as
          | AutoMovieArchetypeProjectile.Model
          | undefined,
        diameter / 2,
      ),
    },
  };
}
