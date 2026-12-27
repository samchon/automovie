import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";
import { touching } from "../contact-surfaces/touching";
import { PROJECTILE_COLORS } from "./PROJECTILE_COLORS";

/**
 * A sphere on the floor, with a fuze on its top where it has one.
 *
 * @param ball What it is made of and how a hand takes it.
 */
export function declareProjectileBall(
  ball: Readonly<AutoMovieArchetypeProjectile.IBall>,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeProjectile.Dimension>,
  params: AutoMovieArchetypeProjectile.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeProjectile.Affordance,
  AutoMovieArchetypeProjectile.Dimension
> {
  const { kind } = params;
  const diameter = { dimension: "diameter" } as const;
  const length = { dimension: "length" } as const;
  const mass = { dimension: "mass" } as const;
  const fuzeRadius = { dimension: "fuzeRadius" } as const;
  const radius = { operator: "*", left: 0.5, right: diameter } as const;
  const fuzeHeight = { operator: "-", left: length, right: diameter } as const;
  const made = params.material;
  const surface = made ?? ball.surface;
  // Another material brings its own look where the author states no color.
  const color = params.colors?.ball ??
    (made === undefined ? ball.color : undefined);
  const coefficient =
    params.dragCoefficient === undefined
      ? ball.drag
      : { dimension: "dragCoefficient" as const };
  const restitution =
    params.restitution === undefined
      ? ball.restitution
      : { dimension: "restitution" as const };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "projectile",
    name: ball.name,
    draw,
    parts: [
      ...(ball.fuzed
        ? ([
            {
              id: "fuze",
              color: params.colors?.fuze ?? PROJECTILE_COLORS.fuze,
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
        ...(color === undefined ? {} : { color }),
        ...(surface === null ? {} : { surface }),
        shape: { type: "sphere", radius },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: kind, align: { y: "min" } } },
      ...(ball.fuzed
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
        symmetry: "round",
        at: {
          part: kind,
          facing: {
            out: { x: -1, y: 0, z: 0 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
        aperture: diameter,
      },
    ]),
    physics: {
      mass,
      material: made ?? ball.material,
      ...(ball.acoustic !== null && made === undefined
        ? { acoustic: ball.acoustic }
        : {}),
      ...(surface === null ? {} : { rests: surface, ground: params.ground }),
      ...(restitution === null ? {} : { restitution }),
      ...(coefficient === null
        ? {}
        : { drag: { coefficient, area: { type: "circle", diameter } } }),
    },
  };
}
