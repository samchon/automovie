import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";
import { PROJECTILE_STEEL_OVER_ASH } from "../stage-prop-geometry/PROJECTILE_STEEL_OVER_ASH";
import { STAGE_TOKEN_NAMES } from "../stage-prop-geometry/STAGE_TOKEN_NAMES";

/**
 * An arrow or a crossbow bolt upright on its nock: a wooden shaft, with a steel
 * head on a bolt.
 */
export function declareProjectileShaft(
  kind: "arrow" | "bolt",
  draw: IAutoMovieModelDraw<AutoMovieArchetypeProjectile.Dimension>,
  params: AutoMovieArchetypeProjectile.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeProjectile.Affordance,
  AutoMovieArchetypeProjectile.Dimension
> {
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const head = { dimension: "head" } as const;
  const headWidth = { dimension: "headWidth" } as const;
  const pinch = { dimension: "pinch" } as const;
  const mass = { dimension: "mass" } as const;
  const headed: boolean = kind === "bolt";
  const wood = headed
    ? ({ operator: "-", left: length, right: head } as const)
    : length;
  const radius = { operator: "*", left: 0.5, right: diameter } as const;
  const headRadius = { operator: "*", left: 0.5, right: headWidth } as const;
  const pinched = {
    out: { x: 0, y: 0, z: -1 },
    along: { x: 0, y: 1, z: 0 },
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "projectile",
    name: STAGE_TOKEN_NAMES[kind],
    draw,
    parts: [
      {
        id: "shaft",
        color: "#b98d5b",
        surface: "wood",
        shape: {
          type: "cylinder",
          radius,
          height: wood,
        },
      },
      ...(headed
        ? ([
            {
              id: "head",
              color: "#55595f",
              density: PROJECTILE_STEEL_OVER_ASH,
              surface: "steel",
              shape: {
                type: "cylinder",
                radius: headRadius,
                height: head,
              },
            },
          ] as const)
        : []),
    ],
    connections: [
      { parent: { part: null }, child: { part: "shaft", align: { y: "min" } } },
      ...(headed
        ? ([
            {
              parent: { part: "shaft", align: { y: "max" } },
              child: { part: "head", align: { y: "min" } },
            },
          ] as const)
        : []),
    ],
    sites: [
      {
        id: "shaft",
        kind: "handle",
        symmetry: "round",
        at: { part: "shaft", facing: pinched },
        grip: "precision",
        aperture: diameter,
        length: wood,
      },
      {
        id: "nockGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "shaft",
          align: { y: "min" },
          offset: { y: pinch },
          facing: pinched,
        },
        grip: "precision",
        aperture: diameter,
        length: pinch,
      },
      {
        id: "nock",
        kind: "socket",
        at: {
          part: "shaft",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
      {
        id: "tip",
        kind: "surface",
        direction: "along",
        at: { part: headed ? "head" : "shaft", align: { y: "max" } },
      },
    ],
    physics: {
      mass,
      material: headed ? "composite" : "wood",
      ...(headed ? { acoustic: "metal" as const } : {}),
      rests: "wood",
      ground: params.ground,
      ...(params.dragCoefficient === undefined
        ? {}
        : {
            drag: {
              coefficient: { dimension: "dragCoefficient" },
              area: { type: "circle", diameter },
            },
          }),
    },
  };
}
