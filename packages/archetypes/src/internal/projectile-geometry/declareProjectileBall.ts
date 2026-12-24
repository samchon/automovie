import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";
import { touching } from "../contact-surfaces/touching";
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
  const made = params.material;
  const surface = { surface: made ?? (stone ? "stone" : "steel") };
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
        // Another material brings its own look.
        ...(made === undefined ? { color: stone ? "#8a8580" : "#6f6f72" } : {}),
        ...(kind === "ball" && made === undefined ? {} : surface),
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
    sites: touching([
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
        grip: params.grip ?? (
          {
            ball: "precision",
            roundShot: "two-hand",
            grenade: "power",
            stone: "power",
          } as const
        )[kind],
        aperture: diameter,
      },
    ]),
    physics: {
      mass,
      material: made ?? (
        {
          ball: "lead",
          roundShot: "iron",
          grenade: "composite",
          stone: "stone",
        } as const
      )[kind],
      ...(kind === "grenade" && made === undefined ? { acoustic: "metal" as const } : {}),
      ...(kind === "ball" && made === undefined
        ? {}
        : { rests: surface.surface, ground: params.ground }),
      ...(restitution === undefined ? {} : { restitution }),
      ...(drag === undefined ? {} : { drag }),
    },
  };
}
