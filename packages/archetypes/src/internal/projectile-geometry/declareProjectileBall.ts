import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";
import { PROJECTILE_FLIGHT } from "../stage-prop-geometry/PROJECTILE_FLIGHT";
import { STAGE_TOKEN_NAMES } from "../stage-prop-geometry/STAGE_TOKEN_NAMES";

/**
 * A ball, a round shot, a throwing stone or a grenade: a sphere on the floor,
 * with a fuze on a grenade's top. A stone's diameter is resolved by the
 * compiler's `Sphere.specificGravityDiameter` law from its mass and specific
 * gravity.
 */
export function declareProjectileBall(
  kind: "ball" | "roundShot" | "grenade" | "stone",
  draw: IAutoMovieModelDraw<AutoMovieArchetypeProjectile.Dimension>,
  params: AutoMovieArchetypeProjectile.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeProjectile.Affordance,
  AutoMovieArchetypeProjectile.Dimension
> {
  const diameter = { dimension: "diameter" } as const;
  const length = { dimension: "length" } as const;
  const mass = { dimension: "mass" } as const;
  const fuzeRadius = { dimension: "fuzeRadius" } as const;
  const radius = { operator: "*", left: 0.5, right: diameter } as const;
  const fuzeHeight = { operator: "-", left: length, right: diameter } as const;
  const stone: boolean = kind === "stone";
  const surface = { surface: stone ? "stone" : "steel" } as const;
  const drag =
    params.dragCoefficient !== undefined
      ? {
          coefficient: { dimension: "dragCoefficient" as const },
          area: { type: "circle" as const, diameter },
        }
      : kind === "roundShot"
        ? {
            coefficient: PROJECTILE_FLIGHT.sphere,
            area: { type: "circle" as const, diameter },
          }
        : undefined;
  const restitution =
    params.restitution !== undefined
      ? { dimension: "restitution" as const }
      : stone
        ? PROJECTILE_FLIGHT.ground
        : undefined;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "projectile",
    name: STAGE_TOKEN_NAMES[kind],
    draw,
    parts: [
      ...(kind === "grenade"
        ? ([
            {
              id: "fuze",
              color: "#3f4a3a",
              shape: {
                type: "cylinder",
                radius: fuzeRadius,
                height: fuzeHeight,
              },
            },
          ] as const)
        : []),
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
      ...(kind === "grenade" ? { acoustic: "metal" as const } : {}),
      ...(kind === "ball"
        ? {}
        : { rests: surface.surface, ground: params.ground }),
      ...(restitution === undefined ? {} : { restitution }),
      ...(drag === undefined ? {} : { drag }),
    },
  };
}
